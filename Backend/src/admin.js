import { randomBytes } from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { ObjectId } from 'mongodb';
import { adminEmail, matchesAdminPassword, parseAdminOrigin, sessionKey, validAdminPassword } from './admin-auth.js';
import { requeueBookingEmail } from './booking-email.js';
import { registerPortfolioRoutes } from './gallery.js';
import { sendError } from './http.js';

const adminPath = '/api/v1/admin';
const sessionDuration = 8 * 60 * 60 * 1000;
const cookieName = 'kim_admin';
const pageSize = 25;
const transitions = new Map([
  ['received', ['contacting', 'closed']],
  ['contacting', ['confirmed', 'closed']],
  ['confirmed', ['closed']],
  ['closed', []],
]);
const legacyCloseReasons = new Map([
  ['declined', 'studio_stopped'], ['cancelled', 'legacy_cancelled'], ['completed', 'completed'],
]);

function closeReasons(status) {
  if (status === 'closed') return [];
  const reasons = ['customer_cancelled', 'studio_stopped'];
  if (status === 'confirmed') reasons.push('completed');
  return reasons;
}

function publicStatus(status) {
  return legacyCloseReasons.has(status) ? 'closed' : status;
}

function bookingSummary({ reference, status: storedStatus, closingReason }) {
  const status = publicStatus(storedStatus);
  return { reference, status, nextStatuses: transitions.get(status) ?? [], closeReasons: closeReasons(status),
    closingReason: closingReason ?? legacyCloseReasons.get(storedStatus) };
}

export function createAdminRouter({ adminUsers, adminSessions, bookings, galleryItems, store }, configuredOrigin) {
  const { origin, secure } = parseAdminOrigin(configuredOrigin);

  const router = express.Router();
  const parseJson = express.json({ limit: '8kb' });
  const cookieOptions = { httpOnly: true, secure, sameSite: 'lax', path: adminPath };
  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    handler: (_request, response) => sendError(response, 429, 'LOGIN_RATE_LIMITED'),
  });

  function sameOrigin(request, response, next) {
    if (request.get('Origin') !== origin) return sendError(response, 403, 'ORIGIN_DENIED');
    next();
  }

  function getSessionKey(request) {
    const token = request.get('Cookie')?.match(/(?:^|;\s*)kim_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
    return token ? sessionKey(token) : null;
  }

  async function requireAdmin(request, response, next) {
    const id = getSessionKey(request);
    const session = id && await adminSessions.findOne({ _id: id, expiresAt: { $gt: new Date() } });
    const admin = session && await adminUsers.findOne({ _id: session.adminId, role: 'admin', active: true }, { projection: { _id: 1 } });
    if (!admin) return sendError(response, 401, 'ADMIN_AUTH_REQUIRED');
    request.adminId = admin._id;
    next();
  }

  router.post('/auth/login', sameOrigin, loginLimit, parseJson, async (request, response) => {
    const email = adminEmail(request.body?.email);
    const password = request.body?.password;
    if (!email || !validAdminPassword(password)) return sendError(response, 401, 'INVALID_CREDENTIALS');

    const admin = await adminUsers.findOne({ email, role: 'admin', active: true });
    if (!await matchesAdminPassword(password, admin?.password)) return sendError(response, 401, 'INVALID_CREDENTIALS');

    const previous = getSessionKey(request);
    if (previous) await adminSessions.deleteOne({ _id: previous });
    const token = randomBytes(32).toString('hex');
    await adminSessions.insertOne({ _id: sessionKey(token), adminId: admin._id, expiresAt: new Date(Date.now() + sessionDuration) });
    response.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionDuration });
    return response.json({ authenticated: true });
  });

  router.get('/auth/me', requireAdmin, (_request, response) => response.json({ authenticated: true }));
  router.post('/auth/logout', sameOrigin, requireAdmin, async (request, response) => {
    const id = getSessionKey(request);
    if (id) await adminSessions.deleteOne({ _id: id });
    response.clearCookie(cookieName, cookieOptions);
    return response.sendStatus(204);
  });

  router.use('/bookings', requireAdmin);
  if (galleryItems) registerPortfolioRoutes(router, galleryItems, store, requireAdmin, sameOrigin, parseJson);

  router.get('/bookings', async (request, response) => {
    const { status, cursor } = request.query;
    if (status !== undefined && !transitions.has(status)) return sendError(response, 400, 'INVALID_STATUS');
    if (cursor !== undefined && (typeof cursor !== 'string' || !/^[a-f0-9]{24}$/i.test(cursor))) {
      return sendError(response, 400, 'INVALID_CURSOR');
    }

    const filter = {};
    if (status) filter.status = status === 'closed' ? { $in: ['closed', ...legacyCloseReasons.keys()] } : status;
    if (cursor) filter._id = { $lt: new ObjectId(cursor) };
    const [totals, bookingsPage] = await Promise.all([
      bookings.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]).toArray(),
      bookings.find(filter, { projection: { reference: 1, status: 1 } }).sort({ _id: -1 }).limit(pageSize + 1).toArray(),
    ]);
    const counts = Object.fromEntries(Array.from(transitions.keys(), (value) => [value, 0]));
    for (const { _id, count } of totals) {
      const group = publicStatus(_id);
      if (transitions.has(group)) counts[group] += count;
    }

    const page = bookingsPage.slice(0, pageSize);
    return response.json({
      total: totals.reduce((sum, row) => sum + row.count, 0),
      counts,
      items: page.map(bookingSummary),
      nextCursor: bookingsPage.length > pageSize ? page.at(-1)._id.toHexString() : null,
    });
  });

  router.get('/bookings/:reference', async (request, response) => {
    const booking = await bookings.findOne({ reference: request.params.reference }, {
      projection: { _id: 0, reference: 1, status: 1, closingReason: 1, fullName: 1, email: 1, phone: 1,
        contactChannel: 1, style: 1, preferredDate: 1, description: 1, submittedAt: 1, 'referenceImages.id': 1,
        'notification.status': 1, 'notification.attempts': 1, 'notification.sentAt': 1, 'notification.lastError': 1 },
    });
    if (!booking) return sendError(response, 404, 'NOT_FOUND');
    const { fullName, email, phone, contactChannel, style, preferredDate, description, submittedAt, notification } = booking;
    return response.json({ ...bookingSummary(booking), fullName, email, phone, contactChannel, style,
      preferredDate, description, submittedAt, notification, referenceImages: booking.referenceImages ?? [] });
  });

  router.get('/bookings/:reference/reference-images/:id', async (request, response) => {
    const { reference, id } = request.params;
    const booking = await bookings.findOne({ reference, 'referenceImages.id': id }, {
      projection: { _id: 0, referenceImages: { $elemMatch: { id } } },
    });
    const image = booking?.referenceImages?.[0];
    if (!image) return sendError(response, 404, 'NOT_FOUND');
    if (!store) return sendError(response, 503, 'REFERENCE_UPLOAD_UNAVAILABLE');
    let source;
    try { source = await store.fetchPrivate(image.publicId); }
    catch { return sendError(response, 502, 'REFERENCE_IMAGE_UNAVAILABLE'); }
    if (!source.ok || !source.body) {
      await source.body?.cancel();
      return sendError(response, 502, 'REFERENCE_IMAGE_UNAVAILABLE');
    }
    response.set({ 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' });
    await pipeline(Readable.fromWeb(source.body), response);
  });

  router.patch('/bookings/:reference/status', sameOrigin, parseJson, async (request, response) => {
    const { expectedStatus, status, closingReason } = request.body ?? {};
    if (!transitions.get(expectedStatus)?.includes(status)) return sendError(response, 422, 'INVALID_TRANSITION');
    if (status === 'closed' && !closeReasons(expectedStatus).includes(closingReason)) {
      return sendError(response, 422, 'INVALID_CLOSING_REASON');
    }

    const { reference } = request.params;
    const now = new Date();
    const update = { status, statusUpdatedAt: now };
    if (status === 'confirmed') update.confirmedAt = now;
    if (status === 'closed') update.closingReason = closingReason;
    const result = await bookings.updateOne({ reference, status: expectedStatus }, {
      $set: update,
      $push: { statusHistory: { from: expectedStatus, to: status, at: now, adminId: request.adminId } },
    });
    if (result.matchedCount) return response.json(bookingSummary({ reference, ...update }));
    const exists = await bookings.findOne({ reference }, { projection: { _id: 1 } });
    return exists ? sendError(response, 409, 'STATUS_CHANGED') : sendError(response, 404, 'NOT_FOUND');
  });

  router.post('/bookings/:reference/notification/retry', sameOrigin, async (request, response) => {
    const { reference } = request.params;
    if (await requeueBookingEmail(bookings, reference)) return response.status(202).json({ status: 'pending' });
    const exists = await bookings.findOne({ reference }, { projection: { _id: 1 } });
    return exists ? sendError(response, 409, 'NOTIFICATION_NOT_FAILED') : sendError(response, 404, 'NOT_FOUND');
  });

  return router;
}
