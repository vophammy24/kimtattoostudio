import { createHash } from 'node:crypto';
import { sendError } from './http.js';
import { portfolioUpload, prepareImage } from './images.js';

export const galleryStyles = new Set(['fineline', 'lettering', 'mini', 'oldschool']);

export async function ensureGalleryIndexes(galleryItems) {
  await galleryItems.createIndex({ published: 1, style: 1, sortOrder: 1, _id: 1 });
}

function portfolioDetails(body) {
  const style = body?.style || null;
  const sortOrder = body?.sortOrder;
  const { vi, en } = body?.alt ?? {};
  if ((style !== null && !galleryStyles.has(style)) || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 999999 ||
    ![vi, en].every((value) => typeof value === 'string' && value.trim() && value.trim().length <= 250)) return null;
  return { style, sortOrder, alt: { vi: vi.trim(), en: en.trim() } };
}

export function registerPortfolioRoutes(router, galleryItems, store, requireAdmin, sameOrigin, parseJson) {
  router.use('/gallery', requireAdmin);
  router.get('/gallery', async (_request, response) => {
    const items = await galleryItems.find({ assetId: { $exists: true } }, {
      projection: { _id: 0, assetId: 1, style: 1, sortOrder: 1, published: 1, alt: 1, imageUrl: 1 },
    }).sort({ sortOrder: 1, _id: 1 }).toArray();
    return response.json({ items, uploadsEnabled: Boolean(store) });
  });

  router.post('/gallery', sameOrigin, (request, response, next) => {
    if (!store) return sendError(response, 503, 'PORTFOLIO_UPLOAD_UNAVAILABLE');
    if (!request.is('multipart/form-data')) return sendError(response, 415, 'UNSUPPORTED_MEDIA_TYPE');
    return portfolioUpload(request, response, next);
  }, async (request, response) => {
    let body;
    try { body = JSON.parse(request.body?.metadata); } catch { return sendError(response, 400, 'INVALID_JSON'); }
    const details = portfolioDetails(body);
    if (!details) return sendError(response, 422, 'INVALID_PORTFOLIO_DETAILS');
    if (!request.file) return sendError(response, 422, 'INVALID_PORTFOLIO_IMAGE');
    const image = await prepareImage(request.file.buffer);
    if (!image) return sendError(response, 422, 'INVALID_PORTFOLIO_IMAGE');

    const publicId = `kim-tattoo/gallery/${createHash('sha256').update(request.file.buffer).digest('hex')}`;
    await galleryItems.updateOne({ _id: publicId }, {
      $setOnInsert: { ...details, publicId, published: false, createdAt: new Date() },
    }, { upsert: true });
    let asset;
    try { asset = await store.uploadPublic(image, publicId); }
    catch { return sendError(response, 502, 'PORTFOLIO_UPLOAD_FAILED'); }
    await galleryItems.updateOne({ _id: publicId }, { $set: { ...asset, updatedAt: new Date() } });
    return response.status(201).json({ assetId: asset.assetId });
  });

  router.patch('/gallery/:assetId', sameOrigin, parseJson, async (request, response) => {
    const details = portfolioDetails(request.body);
    const published = request.body?.published;
    if (!details || typeof published !== 'boolean') return sendError(response, 422, 'INVALID_PORTFOLIO_DETAILS');
    const result = await galleryItems.updateOne({ assetId: request.params.assetId }, {
      $set: { ...details, published, updatedAt: new Date() },
    });
    if (!result.matchedCount) return sendError(response, 404, 'NOT_FOUND');
    return response.sendStatus(204);
  });
}

export function galleryHandler(galleryItems) {
  return async (request, response) => {
    const { style } = request.query;
    if (style !== undefined && !galleryStyles.has(style)) return sendError(response, 400, 'INVALID_STYLE');

    const filter = { published: true };
    if (style) filter.style = style;
    const items = await galleryItems.find(filter, {
      projection: { _id: 0, assetId: 1, style: 1, imageUrl: 1, alt: 1, width: 1, height: 1 },
    }).sort({ style: 1, sortOrder: 1, _id: 1 }).toArray();

    return response.json({ items: items.map(({ assetId, ...image }) => ({ id: assetId, ...image })) });
  };
}
