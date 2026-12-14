import { MongoClient } from 'mongodb';
import { ensureBookingIndexes } from './bookings.js';

export async function openBookings() {
  const { MONGODB_URI, MONGODB_DATABASE = 'kimtattoostudio' } = process.env;
  if (!MONGODB_URI) throw new Error('MONGODB_URI is required');

  const client = new MongoClient(MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
    writeConcern: { w: 'majority' },
  });
  try {
    await client.connect();
    const database = client.db(MONGODB_DATABASE);
    const bookings = database.collection('bookings');
    await ensureBookingIndexes(bookings);
    return { client, bookings, database };
  } catch (error) {
    await client.close();
    throw error;
  }
}

export function adminCollections(database) {
  return { adminUsers: database.collection('adminUsers'), adminSessions: database.collection('adminSessions') };
}
