import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import isEmail from 'validator/lib/isEmail.js';

const deriveKey = promisify(scrypt);
const keyLength = 64;
const dummySalt = Buffer.alloc(16);
const dummyHash = Buffer.alloc(keyLength);

export function parseAdminOrigin(configuredOrigin = 'http://localhost:5173') {
  const url = URL.parse(configuredOrigin);
  const local = url?.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!url || configuredOrigin !== url.origin || (!local && url.protocol !== 'https:')) {
    throw new Error('ADMIN_ORIGIN must be an HTTPS origin or an HTTP loopback origin');
  }
  return { origin: url.origin, secure: !local };
}

export function adminEmail(value) {
  if (typeof value !== 'string') return '';
  const email = value.trim().toLowerCase();
  return isEmail(email) ? email : '';
}

export function validAdminPassword(value) {
  return typeof value === 'string' && value.length >= 12 && Buffer.byteLength(value, 'utf8') <= 256;
}

export async function hashAdminPassword(password) {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt, keyLength);
  return { salt: salt.toString('hex'), hash: key.toString('hex') };
}

export async function matchesAdminPassword(password, credentials) {
  const salt = credentials ? Buffer.from(credentials.salt, 'hex') : dummySalt;
  const hash = credentials ? Buffer.from(credentials.hash, 'hex') : dummyHash;
  const key = await deriveKey(password, salt, keyLength);
  return timingSafeEqual(key, hash) && Boolean(credentials);
}

export function sessionKey(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function ensureAdminIndexes({ adminUsers, adminSessions }) {
  await adminUsers.createIndex({ email: 1 }, { unique: true });
  await adminSessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
}
