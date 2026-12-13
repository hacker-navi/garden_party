import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/garden_party_awards',
  jwtSecret: process.env.JWT_SECRET || 'garden-party-awards-super-secret-jwt-key-2026',
  voterJwtSecret: process.env.VOTER_JWT_SECRET || 'garden-party-voter-secret-jwt-key-2026',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@gardenparty.com').toLowerCase(),
  adminUsername: (process.env.ADMIN_USERNAME || 'admin').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@2026',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  isProduction: process.env.NODE_ENV === 'production',
};

export const isCloudinaryConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);
