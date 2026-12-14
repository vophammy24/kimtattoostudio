import { setTimeout as delay } from 'node:timers/promises';
import { createBookingMailer, requeueBookingEmail, sendNextBookingEmail } from './booking-email.js';
import { openBookings } from './database.js';

async function main(args) {
  if (args.length) {
    if (args.length !== 2 || args[0] !== '--retry' || !/^KIM-[a-f0-9-]{36}$/.test(args[1])) {
      throw new Error('Use worker:email or worker:email -- --retry KIM-<reference>');
    }
    const { client, bookings } = await openBookings();
    try {
      const requeued = await requeueBookingEmail(bookings, args[1]);
      console.log(requeued ? 'Failed booking email queued again' : 'No failed booking email matched that reference');
      if (!requeued) process.exitCode = 1;
    } finally {
      await client.close();
    }
    return;
  }

  const mailer = createBookingMailer(process.env);
  const shutdown = new AbortController();
  const stop = () => shutdown.abort();
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  let client;
  try {
    const database = await openBookings();
    client = database.client;
    console.log('Booking email worker started');
    while (!shutdown.signal.aborted) {
      try {
        if (await sendNextBookingEmail(database.bookings, mailer)) continue;
      } catch (error) {
        console.error('Booking email worker could not update the queue:', error.name);
      }
      await delay(2000, undefined, { signal: shutdown.signal }).catch((error) => {
        if (error.name !== 'AbortError') throw error;
      });
    }
  } finally {
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    mailer.close();
    await client?.close();
  }
}

main(process.argv.slice(2)).catch((error) => {
  console.error('Booking email worker failed:', error.constructor === Error ? error.message : error.name);
  process.exitCode = 1;
});
