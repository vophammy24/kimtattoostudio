import { createHash } from 'node:crypto';
import { open } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { openBookings } from './database.js';
import { ensureGalleryIndexes, galleryStyles } from './gallery.js';
import { createImageStore, prepareImage } from './images.js';

const maxBytes = 10 * 1024 * 1024;

class InputError extends Error {}

async function readImage(path) {
  let file;
  try {
    file = await open(path, 'r');
    const info = await file.stat();
    if (!info.isFile() || info.size === 0 || info.size > maxBytes) {
      throw new InputError('Choose a nonempty image file up to 10 MiB');
    }
    const buffer = Buffer.alloc(info.size + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await file.read(buffer, length, buffer.length - length);
      if (bytesRead === 0) break;
      length += bytesRead;
    }
    if (length !== info.size) throw new InputError('The image size changed while reading it. Try the upload again');
    return buffer.subarray(0, length);
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('Cannot read the image file');
  } finally {
    await file?.close();
  }
}

async function main(args) {
  const { values } = parseArgs({ args, options: {
    file: { type: 'string' }, style: { type: 'string' },
    'alt-vi': { type: 'string' }, 'alt-en': { type: 'string' }, sort: { type: 'string', default: '0' },
  } });
  const { file, style, sort } = values;
  const alt = { vi: values['alt-vi']?.trim(), en: values['alt-en']?.trim() };
  if (!file || !galleryStyles.has(style) || !alt.vi || !alt.en || alt.vi.length > 250 || alt.en.length > 250 || !/^\d{1,6}$/.test(sort)) {
    throw new InputError('Provide --file, --style (fineline, lettering, mini, oldschool), --alt-vi and --alt-en (up to 250 characters). Optional --sort accepts 0 to 999999');
  }

  const store = createImageStore();
  if (!store) throw new InputError('Set the Cloudinary credentials in Backend/.env');
  const source = await readImage(file);
  const image = await prepareImage(source);
  if (!image) throw new InputError('Choose a valid JPEG, PNG or WebP file');
  const publicId = `kim-tattoo/gallery/${style}/${createHash('sha256').update(source).digest('hex')}`;

  const { client, database } = await openBookings();
  try {
    const galleryItems = database.collection('galleryItems');
    await ensureGalleryIndexes(galleryItems);
    await galleryItems.updateOne({ _id: publicId }, {
      $setOnInsert: { publicId, style, published: false, createdAt: new Date() },
    }, { upsert: true });

    const asset = await store.uploadPublic(image, publicId);
    const result = await galleryItems.updateOne({ _id: publicId }, { $set: {
      ...asset, alt, sortOrder: Number(sort), published: true, updatedAt: new Date(),
    } });
    if (!result.matchedCount) throw new InputError('Gallery record disappeared during upload. Retry with the same file');
    console.log('Gallery image published:', publicId);
  } finally {
    await client.close();
  }
}

main(process.argv.slice(2)).catch((error) => {
  const detail = error instanceof InputError ? error.message : error.http_code ?? error.code ?? error.name ?? 'unknown error';
  console.error('Gallery upload failed:', detail);
  process.exitCode = 1;
});
