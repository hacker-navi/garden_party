import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import { uploadsDir } from './config/upload.js';
import { errorHandler } from './middleware/errorHandler.js';
import adminAuthRoutes from './routes/adminAuthRoutes.js';
import adminCategoryRoutes from './routes/adminCategoryRoutes.js';
import adminNomineeRoutes from './routes/adminNomineeRoutes.js';
import adminAnalyticsRoutes from './routes/adminAnalyticsRoutes.js';
import adminVoterRoutes from './routes/adminVoterRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import voteRoutes from './routes/voteRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'];
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Serve uploaded nominee photographs
  app.use('/uploads/nominees', express.static(uploadsDir));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Admin routes (protected by requireAdmin inside route modules)
  app.use('/api/admin/auth', adminAuthRoutes);
  app.use('/api/admin/categories', adminCategoryRoutes);
  app.use('/api/admin/nominees', adminNomineeRoutes);
  app.use('/api/admin/analytics', adminAnalyticsRoutes);
  app.use('/api/admin/voters', adminVoterRoutes);

  // Public voter portal & voting routes
  app.use('/api/public', publicRoutes);
  app.use('/api/votes', voteRoutes);

  // Serve built React app in production if present
  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        return next();
      }
      return res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  app.use((_req, res) => {
    res.status(404).json({ message: 'API endpoint not found' });
  });

  app.use(errorHandler);

  return app;
}
