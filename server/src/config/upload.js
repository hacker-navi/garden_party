import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';
import { env, isCloudinaryConfigured } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const uploadsDir = path.resolve(__dirname, '../../uploads/nominees');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export const uploadNomineePhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Only JPG, PNG, WEBP, and GIF images are allowed');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

/**
 * Persists an uploaded image buffer to Cloudinary (if configured) or local disk.
 * Returns `{ photoUrl, photoPublicId }`.
 */
export async function persistNomineeImage(file) {
  if (!file) {
    return null;
  }

  if (isCloudinaryConfigured) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'garden-party-awards/nominees',
          transformation: [{ width: 900, height: 900, crop: 'limit', quality: 'auto' }],
        },
        (error, uploaded) => {
          if (error) reject(error);
          else resolve(uploaded);
        }
      );
      stream.end(file.buffer);
    });

    return {
      photoUrl: result.secure_url,
      photoPublicId: result.public_id,
    };
  }

  const ext = MIME_TO_EXT[file.mimetype] || path.extname(file.originalname) || '.jpg';
  const filename = `nominee-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const targetPath = path.join(uploadsDir, filename);
  await fs.promises.writeFile(targetPath, file.buffer);

  return {
    photoUrl: `/uploads/nominees/${filename}`,
    photoPublicId: filename,
  };
}

/**
 * Removes a stored nominee image from Cloudinary or local disk when replaced or deleted.
 */
export async function removeStoredImage(photoUrl, photoPublicId) {
  if (!photoUrl) return;
  try {
    if (isCloudinaryConfigured && photoPublicId && !photoUrl.startsWith('/uploads/')) {
      await cloudinary.uploader.destroy(photoPublicId);
      return;
    }
    if (photoUrl.startsWith('/uploads/nominees/')) {
      const safeName = path.basename(photoUrl);
      const localPath = path.join(uploadsDir, safeName);
      if (fs.existsSync(localPath)) {
        await fs.promises.unlink(localPath);
      }
    }
  } catch (err) {
    console.warn('Image cleanup warning:', err.message);
  }
}
