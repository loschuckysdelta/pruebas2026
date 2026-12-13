import { MongoClient } from 'mongodb';
import { createApp } from './app.mjs';

export async function connectApp(options) {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    const error = new Error('Configura MONGODB_URI en el entorno o en el archivo .env.');
    error.code = 'MONGODB_URI sin configurar';
    throw error;
  }

  const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await mongo.connect();
    const db = mongo.db(process.env.MONGODB_DB?.trim() || undefined);
    return { app: await createApp({ ...options, db }), mongo };
  } catch (error) {
    await mongo.close();
    throw error;
  }
}
