import { adminEmail, ensureAdminIndexes, hashAdminPassword, validAdminPassword } from './admin-auth.js';
import { adminCollections, openBookings } from './database.js';

async function main() {
  const email = adminEmail(process.env.ADMIN_EMAIL);
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !validAdminPassword(password)) {
    throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters and at most 256 bytes');
  }

  const { client, database } = await openBookings();
  try {
    const admin = adminCollections(database);
    await ensureAdminIndexes(admin);
    await admin.adminUsers.insertOne({
      email, password: await hashAdminPassword(password), role: 'admin', active: true, createdAt: new Date(),
    });
    console.log('Admin account created');
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  const message = error.code === 11000 ? 'An admin account already exists for this email' :
    error.constructor === Error ? error.message : error.name;
  console.error('Admin setup failed:', message);
  process.exitCode = 1;
});
