import express from 'express';
import { MongoError } from 'mongodb';
import { checkBookingSubmission, parseBooking, submitBooking } from './bookings.js';
import { galleryHandler } from './gallery.js';
import { sendError } from './http.js';
import { referenceUpload } from './images.js';
import { cleanReferenceUpload, prepareReferences, startReferenceUpload } from './reference-images.js';

const bookingPath = '/api/v1/bookings';
const galleryPath = '/api/v1/gallery';
const parseJson = express.json({ limit: '8kb' });

export function createApp(bookings, adminRouter, galleryItems, { store, journal } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });

  app.get(`${bookingPath}/capabilities`, (_request, response) => response.json({ referenceImages: Boolean(store && journal) }));

  app.post(bookingPath, (request, response, next) => {
    const key = request.get('Idempotency-Key');
    if (!key || !/^[A-Za-z0-9_-]{16,128}$/.test(key)) {
      return sendError(response, 400, 'INVALID_IDEMPOTENCY_KEY');
    }
    if (request.is('application/json')) return parseJson(request, response, next);
    if (!request.is('multipart/form-data')) return sendError(response, 415, 'UNSUPPORTED_MEDIA_TYPE');
    if (!store || !journal) return sendError(response, 503, 'REFERENCE_UPLOAD_UNAVAILABLE');
    return referenceUpload(request, response, next);
  }, async (request, response) => {
    const key = request.get('Idempotency-Key');
    let body = request.body;
    if (request.files) {
      try { body = JSON.parse(body?.booking); } catch { return sendError(response, 400, 'INVALID_JSON'); }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return sendError(response, 400, 'INVALID_JSON');

    const { fields, details } = parseBooking(body);
    if (fields) return sendError(response, 422, 'VALIDATION_FAILED', fields);

    let result;
    if (request.files?.length) {
      const { references, error } = await prepareReferences(request.files);
      if (error) return sendError(response, error === 'REFERENCE_SIZE' ? 413 : 422, error);
      const hashes = references.map(({ hash }) => hash);
      result = await checkBookingSubmission(bookings, key, details, hashes);
      if (!result) {
        const attempt = await startReferenceUpload(journal, references.length);
        const cleanup = () => cleanReferenceUpload(journal, store, attempt).catch(() => {});
        let uploaded = 0;
        try {
          for (const [index, { buffer }] of references.entries()) {
            await store.uploadPrivate(buffer, attempt.images[index].publicId);
            uploaded += 1;
          }
        } catch {
          // A timeout can leave the last upload in flight at the provider.
          await Promise.allSettled(attempt.images.slice(0, uploaded).map(({ publicId }) => store.deletePrivate(publicId)));
          return sendError(response, 502, 'REFERENCE_UPLOAD_FAILED');
        }
        result = await submitBooking(bookings, key, details, { attempt, hashes });
        if (result.created) await journal.deleteOne({ _id: attempt.id }).catch(() => {});
        else await cleanup();
      }
    } else result = await submitBooking(bookings, key, details);
    if (result.fields) return sendError(response, 422, 'VALIDATION_FAILED', result.fields);
    if (result.conflict) return sendError(response, 409, 'IDEMPOTENCY_CONFLICT');

    return response.status(result.created ? 201 : 200).json({
      reference: result.booking.reference,
      status: 'received',
      submittedAt: result.booking.submittedAt,
    });
  });

  if (adminRouter) app.use('/api/v1/admin', adminRouter);
  if (galleryItems) app.get(galleryPath, galleryHandler(galleryItems));
  app.use((_request, response) => sendError(response, 404, 'NOT_FOUND'));
  app.use((error, request, response, next) => {
    if (response.headersSent) return next(error);
    if (error.name === 'MulterError') return sendError(response, 413, 'UPLOAD_LIMIT');
    if (error.status === 413) return sendError(response, 413, 'REQUEST_TOO_LARGE');
    if (error.status === 415) return sendError(response, 415, 'UNSUPPORTED_MEDIA_TYPE');
    if (error.status === 400) return sendError(response, 400, 'INVALID_JSON');

    console.error('API request failed:', error.name);
    if (error instanceof MongoError) {
      const code = request.path === bookingPath ? 'BOOKING_UNAVAILABLE' :
        request.path === galleryPath ? 'GALLERY_UNAVAILABLE' : 'ADMIN_UNAVAILABLE';
      return sendError(response, 503, code);
    }
    return sendError(response, 500, 'INTERNAL_ERROR');
  });
  return app;
}
