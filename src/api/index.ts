import 'reflect-metadata';
import { loadConfig } from './config/config-loader.js';
import { MongoInstaller } from './installers/mongo.installer.js';
import { createApp, registerLayers } from './app.js';

async function bootstrap(): Promise<void> {
  const config = loadConfig();

  await MongoInstaller.install(config);
  console.log('[DB] Connected to MongoDB Atlas (database: gemini)');

  await registerLayers(config);
  const app = createApp(config);

  const server = app.listen(config.port, () => {
    console.log(`[Server] Running on port ${config.port} (${config.nodeEnv})`);
  });

  const shutdown = async () => {
    console.log('[Server] Shutting down gracefully...');
    server.close(async () => {
      await MongoInstaller.disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[Startup Error]', err);
  process.exit(1);
});
