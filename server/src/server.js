import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureDefaultAdmin, ensureDefaultSettings, migrateLegacyRecords } from './utils/seed.js';

async function startServer() {
  try {
    await connectDB();
    await ensureDefaultAdmin();
    await ensureDefaultSettings();
    await migrateLegacyRecords();

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`Awards Platform API running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
