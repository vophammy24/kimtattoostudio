import { createApp } from './app.js';
import { createAdminRouter } from './admin.js';
import { ensureAdminIndexes } from './admin-auth.js';
import { adminCollections, openBookings } from './database.js';
import { ensureGalleryIndexes } from './gallery.js';
import { createImageStore } from './images.js';
import { sweepReferenceUploads } from './reference-images.js';

const { HOST = '127.0.0.1', PORT = '3001', ADMIN_ORIGIN = 'http://localhost:5173' } = process.env;

async function start() {
  const port = Number(PORT);
  if (!/^\d+$/.test(PORT) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535');

  const { client, bookings, database } = await openBookings();
  try {
    const admin = adminCollections(database);
    const galleryItems = database.collection('galleryItems');
    const journal = database.collection('bookingImageUploads');
    const store = createImageStore();
    const router = createAdminRouter({ ...admin, bookings, galleryItems, store }, ADMIN_ORIGIN);
    await Promise.all([ensureAdminIndexes(admin), ensureGalleryIndexes(galleryItems), journal.createIndex({ cleanupAfter: 1 })]);
    const server = createApp(bookings, router, galleryItems, { store, journal }).listen(port, HOST);
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    console.log(`Booking API listening on http://${HOST}:${port}`);
    let timer;
    async function sweep() {
      try { await sweepReferenceUploads(journal, bookings, store); }
      catch (error) { console.warn('Reference image cleanup will retry:', error.name); }
      if (server.listening) timer = setTimeout(sweep, 60_000).unref();
    }
    if (store) void sweep();

    function stop() {
      clearTimeout(timer);
      server.close(async (error) => {
        if (error) process.exitCode = 1;
        await client.close();
      });
    }

    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  } catch (error) {
    await client.close();
    throw error;
  }
}

start().catch((error) => {
  // Driver errors can contain connection details. Only report their type.
  console.error('Failed to start booking API:', error.constructor === Error ? error.message : error.name);
  process.exitCode = 1;
});
