import { randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';
import isEmail from 'validator/lib/isEmail.js';
import { parseAdminOrigin } from './admin-auth.js';

const retryDelays = [60_000, 300_000];
const maxAttempts = retryDelays.length + 1;
const leaseDuration = 300_000;

export function createBookingMailer({ SMTP_URL, BOOKING_EMAIL_FROM: from, BOOKING_EMAIL_TO: to, ADMIN_ORIGIN }) {
  if (!SMTP_URL) throw new Error('SMTP_URL is required');
  if (!from || !isEmail(from) || !to || !isEmail(to)) {
    throw new Error('BOOKING_EMAIL_FROM and BOOKING_EMAIL_TO must each contain one email address');
  }

  const url = URL.parse(SMTP_URL);
  if (!url?.hostname || !['smtp:', 'smtps:'].includes(url.protocol) || url.search || url.hash || !['', '/'].includes(url.pathname)) {
    throw new Error('SMTP_URL must be an smtp:// or smtps:// connection URL without parameters');
  }

  const secure = url.protocol === 'smtps:';
  const { origin } = parseAdminOrigin(ADMIN_ORIGIN);
  const localCapture = url.hostname === '127.0.0.1' && !url.username && !url.password;
  const transport = nodemailer.createTransport({
    host: url.hostname,
    port: Number(url.port || (secure ? 465 : 587)),
    secure,
    requireTLS: !secure && !localCapture,
    auth: url.username ? { user: decodeURIComponent(url.username), pass: decodeURIComponent(url.password) } : undefined,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  const messageDomain = from.slice(from.lastIndexOf('@') + 1);

  return {
    close: () => transport.close(),
    async send(booking) {
      const detail = new URL('/admin/', origin);
      detail.searchParams.set('booking', booking.reference);
      const receipt = await transport.sendMail({
        from,
        to,
        messageId: `<${booking.reference.toLowerCase()}@${messageDomain}>`,
        subject: `KIM Tattoo Studio · Booking ${booking.reference}`,
        text: [
          `Mã yêu cầu / Reference: ${booking.reference}`,
          `Thời điểm nhận / Received at (UTC): ${booking.submittedAt.toISOString()}`,
          `Xem chi tiết / View booking: ${detail.href}`,
        ].join('\n'),
      });
      if (!receipt.accepted.length || receipt.rejected.length) throw new Error('Recipient not accepted');
    },
  };
}

export async function sendNextBookingEmail(bookings, mailer) {
  const now = new Date();
  await bookings.updateMany({
    'notification.status': 'sending',
    'notification.availableAt': { $lte: now },
    'notification.attempts': { $gte: maxAttempts },
  }, {
    $set: { 'notification.status': 'failed', 'notification.lastError': 'DELIVERY_UNCONFIRMED' },
    $unset: { 'notification.availableAt': '', 'notification.leaseId': '' },
  });

  const leaseId = randomUUID();
  const booking = await bookings.findOneAndUpdate({
    $or: [
      { 'notification.status': 'pending', 'notification.availableAt': { $exists: false } },
      { 'notification.status': { $in: ['pending', 'sending'] }, 'notification.availableAt': { $lte: now } },
    ],
  }, {
    $set: {
      'notification.status': 'sending',
      'notification.leaseId': leaseId,
      'notification.availableAt': new Date(now.getTime() + leaseDuration),
    },
    $inc: { 'notification.attempts': 1 },
  }, {
    sort: { 'notification.availableAt': 1, submittedAt: 1 },
    returnDocument: 'after',
  });
  if (!booking) return false;

  const owned = { _id: booking._id, 'notification.status': 'sending', 'notification.leaseId': leaseId };
  const finished = { 'notification.leaseId': '', 'notification.availableAt': '' };
  try {
    await mailer.send(booking);
  } catch (error) {
    const retryDelay = retryDelays[booking.notification.attempts - 1];
    const lastError = Number.isInteger(error.responseCode) ? `SMTP_${error.responseCode}` : 'SMTP_ERROR';
    const set = { 'notification.status': retryDelay ? 'pending' : 'failed', 'notification.lastError': lastError };
    if (retryDelay) {
      set['notification.availableAt'] = new Date(Date.now() + retryDelay);
      delete finished['notification.availableAt'];
    }
    await bookings.updateOne(owned, { $set: set, $unset: finished });
    console.warn('Booking notification delivery failed:', booking.reference, lastError);
    return true;
  }

  await bookings.updateOne(owned, {
    $set: { 'notification.status': 'sent', 'notification.sentAt': new Date() },
    $unset: { ...finished, 'notification.lastError': '' },
  });
  return true;
}

export async function requeueBookingEmail(bookings, reference) {
  const result = await bookings.updateOne({ reference, 'notification.status': 'failed' }, {
    $set: { notification: { status: 'pending', attempts: 0, availableAt: new Date() } },
  });
  return result.modifiedCount === 1;
}
