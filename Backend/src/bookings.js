import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { getCountryCallingCode, isSupportedCountry, parsePhoneNumberFromString } from 'libphonenumber-js/max';
import isEmail from 'validator/lib/isEmail.js';
import { galleryStyles } from './gallery.js';

const contactChannels = new Set(['phone', 'email', 'whatsapp', 'zalo']);
const consentVersion = 'booking-v1';
const studioDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
});

function studioToday() {
  const parts = Object.fromEntries(studioDate.formatToParts().map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseBooking(body) {
  const fields = {};
  const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
  if (!fullName) fields.fullName = 'REQUIRED';
  else if (fullName.length > 120 || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(fullName)) fields.fullName = 'INVALID_NAME';

  if (body?.consent !== true) fields.consent = 'CONSENT_REQUIRED';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  if (!email) fields.email = 'REQUIRED';
  else if (!isEmail(email)) fields.email = 'INVALID_EMAIL';

  const country = typeof body?.phone?.country === 'string' ? body.phone.country.trim().toUpperCase() : '';
  const number = typeof body?.phone?.number === 'string' ? body.phone.number.trim() : '';
  if (!country) fields['phone.country'] = 'REQUIRED';
  else if (!isSupportedCountry(country)) fields['phone.country'] = 'INVALID_COUNTRY';
  if (!number) fields['phone.number'] = 'REQUIRED';

  let phone;
  if (!fields['phone.country'] && !fields['phone.number']) {
    if (number.length <= 50) phone = parsePhoneNumberFromString(number, { defaultCountry: country, extract: false });
    if (!phone?.isValid() || phone.ext) {
      fields['phone.number'] = 'INVALID_PHONE';
    } else if (phone.countryCallingCode !== getCountryCallingCode(country) || (phone.country && phone.country !== country)) {
      fields['phone.number'] = 'COUNTRY_MISMATCH';
    }
  }

  const options = {};
  for (const [key, valid, error] of [
    ['contactChannel', (value) => contactChannels.has(value), 'INVALID_CHANNEL'],
    ['style', (value) => galleryStyles.has(value), 'INVALID_STYLE'],
    ['preferredDate', isCalendarDate, 'INVALID_DATE'],
    ['description', (value) => value.length <= 2000 && !/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/.test(value), 'INVALID_DESCRIPTION'],
  ]) {
    if (body?.[key] === undefined) continue;
    const value = body[key];
    if (typeof value !== 'string') fields[key] = error;
    else if (value.trim()) {
      if (valid(value.trim())) options[key] = value.trim();
      else fields[key] = error;
    }
  }

  if (Object.keys(fields).length) return { fields };

  const at = email.lastIndexOf('@');
  return {
    details: {
      fullName,
      email: email.slice(0, at + 1) + email.slice(at + 1).toLowerCase(),
      phone: { country, number: phone.number },
      ...options,
    },
  };
}

export async function ensureBookingIndexes(bookings) {
  await bookings.createIndexes([
    { key: { idempotencyKey: 1 }, unique: true },
    { key: { referenceUploadId: 1 }, sparse: true },
    { key: { reference: 1 }, unique: true },
    { key: { status: 1, submittedAt: -1, _id: -1 } },
    { key: { 'notification.status': 1, 'notification.availableAt': 1 } },
  ]);
}

function replayBooking(existing, details, hashes) {
  const previous = {};
  for (const key of ['fullName', 'email', 'phone', 'contactChannel', 'style', 'preferredDate', 'description']) {
    if (existing[key] !== undefined) previous[key] = existing[key];
  }
  return isDeepStrictEqual(previous, details) && existing.consent?.accepted === true &&
    isDeepStrictEqual(existing.referenceHashes ?? [], hashes)
    ? { booking: existing, created: false }
    : { conflict: true };
}

export async function checkBookingSubmission(bookings, key, details, hashes) {
  const existing = await bookings.findOne({ idempotencyKey: key });
  if (existing) return replayBooking(existing, details, hashes);
  if (details.preferredDate && details.preferredDate < studioToday()) return { fields: { preferredDate: 'DATE_IN_PAST' } };
  return null;
}

export async function submitBooking(bookings, idempotencyKey, details, { attempt, hashes = [] } = {}) {
  if (!attempt && details.preferredDate && details.preferredDate < studioToday()) {
    return checkBookingSubmission(bookings, idempotencyKey, details, hashes);
  }

  const submittedAt = new Date();
  const booking = {
    reference: `KIM-${randomUUID()}`,
    idempotencyKey,
    ...details,
    ...(attempt && { referenceUploadId: attempt.id, referenceImages: attempt.images, referenceHashes: hashes }),
    consent: { accepted: true, version: consentVersion, acceptedAt: submittedAt },
    status: 'received',
    submittedAt,
    notification: { status: 'pending', attempts: 0, availableAt: submittedAt },
  };

  try {
    await bookings.insertOne(booking);
    return { booking, created: true };
  } catch (error) {
    if (error.code !== 11000) throw error;
    const existing = await bookings.findOne({ idempotencyKey });
    if (!existing) throw error;
    return replayBooking(existing, details, hashes);
  }
}
