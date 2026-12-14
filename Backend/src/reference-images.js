import { createHash, randomUUID } from 'node:crypto';
import { maxReferenceBytes, prepareImage } from './images.js';

export async function prepareReferences(files) {
  if (files.reduce((bytes, file) => bytes + file.size, 0) > maxReferenceBytes) return { error: 'REFERENCE_SIZE' };
  const references = [];
  for (const file of files) {
    const buffer = await prepareImage(file.buffer);
    if (!buffer) return { error: 'INVALID_REFERENCE_IMAGE' };
    references.push({ buffer, hash: createHash('sha256').update(file.buffer).digest('hex') });
  }
  return { references };
}

export async function startReferenceUpload(journal, count) {
  const id = randomUUID();
  const images = Array.from({ length: count }, (_, index) => ({ id: String(index + 1), publicId: `kim-tattoo/references/${id}/${index + 1}` }));
  await journal.insertOne({ _id: id, images, cleanupAfter: new Date(Date.now() + 30 * 60_000) });
  return { id, images };
}

export async function cleanReferenceUpload(journal, store, attempt) {
  const results = await Promise.allSettled(attempt.images.map(({ publicId }) => store.deletePrivate(publicId)));
  if (results.every(({ status }) => status === 'fulfilled')) await journal.deleteOne({ _id: attempt.id });
}

export async function sweepReferenceUploads(journal, bookings, store) {
  const attempts = await journal.find({ cleanupAfter: { $lte: new Date() } }).sort({ cleanupAfter: 1 }).limit(20).toArray();
  for (const { _id: id, images } of attempts) {
    if (await bookings.findOne({ referenceUploadId: id }, { projection: { _id: 1 } })) await journal.deleteOne({ _id: id });
    else {
      await journal.updateOne({ _id: id }, { $set: { cleanupAfter: new Date(Date.now() + 5 * 60_000) } });
      await cleanReferenceUpload(journal, store, { id, images });
    }
  }
}
