import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import sharp from 'sharp';

const formats = new Set(['jpeg', 'png', 'webp']);
const maxFile = 10 * 1024 * 1024;
export const maxReferences = 5;
export const maxReferenceBytes = 30 * 1024 * 1024;
export const portfolioUpload = multer({ limits: { fileSize: maxFile, files: 1, fields: 1, fieldSize: 8192, parts: 4 } }).single('image');
export const referenceUpload = multer({ limits: { fileSize: maxFile, files: maxReferences, fields: 1, fieldSize: 8192, parts: 8 } }).array('referenceImages', maxReferences);

export async function prepareImage(buffer) {
  try {
    const image = sharp(buffer, { limitInputPixels: 25_000_000, failOn: 'warning' });
    if (!formats.has((await image.metadata()).format)) return null;
    return await image.rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
  } catch {
    return null;
  }
}

export function createImageStore(env = process.env) {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = env;
  if (!env.CLOUDINARY_URL && CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
    cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET });
  }
  const { cloud_name, api_key, api_secret } = cloudinary.config();
  if (!cloud_name || !api_key || !api_secret) return null;

  async function upload(buffer, publicId, type) {
    let asset = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({
        public_id: publicId, resource_type: 'image', type, overwrite: false, timeout: 60_000,
      }, (error, result) => error ? reject(error) : resolve(result));
      stream.on('error', reject);
      stream.end(buffer);
    });
    if (asset.existing && (!asset.width || !asset.height || !asset.asset_id || !asset.version)) {
      asset = await cloudinary.api.resource(publicId, { resource_type: 'image', type });
    }
    if (asset.public_id !== publicId || asset.type !== type || !asset.asset_id || !asset.width || !asset.height) {
      throw new Error('Unexpected image metadata');
    }
    return asset;
  }

  return {
    async uploadPublic(buffer, publicId) {
      const asset = await upload(buffer, publicId, 'upload');
      const imageUrl = cloudinary.url(publicId, {
        secure: true, type: 'upload', resource_type: 'image', version: asset.version,
        transformation: [{ width: 1100, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
      });
      return { assetId: asset.asset_id, width: asset.width, height: asset.height, imageUrl };
    },
    async uploadPrivate(buffer, publicId) {
      await upload(buffer, publicId, 'authenticated');
    },
    async deletePrivate(publicId) {
      const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image', type: 'authenticated', timeout: 20_000 });
      if (result.result !== 'ok' && result.result !== 'not found') throw new Error('Image deletion pending');
    },
    fetchPrivate(publicId) {
      const url = cloudinary.utils.private_download_url(publicId, 'webp', {
        resource_type: 'image', type: 'authenticated', expires_at: Math.floor(Date.now() / 1000) + 60,
      });
      return fetch(url, { signal: AbortSignal.timeout(20000) });
    },
  };
}
