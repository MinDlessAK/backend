import mongoose from 'mongoose';
import type { AppConfig } from '../../models/base/app.config.js';
import { ensureSrvDnsSupport } from '../../infrastructure/mongo-dns.js';

export const MongoInstaller = {
  async install(config: AppConfig): Promise<void> {
    if (mongoose.connection.readyState === 1) return;

    ensureSrvDnsSupport(config.mongo.connectionString);
    mongoose.set('strictQuery', true);
    await mongoose.connect(config.mongo.connectionString, {
      serverSelectionTimeoutMS: 10000,
    });
  },

  async disconnect(): Promise<void> {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  },
};
