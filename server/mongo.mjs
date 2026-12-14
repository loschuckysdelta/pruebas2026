import { MongoClient } from 'mongodb';
import { createApp } from './app.mjs';

export async function connectApp(options) {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    const error = new Error('Configura MONGODB_URI en el entorno o en el archivo .env.');
    error.code = 'MONGODB_URI_MISSING';
    throw error;
  }

  let mongo;
  try {
    mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
    await mongo.connect();
    const db = mongo.db(process.env.MONGODB_DB?.trim() || undefined);
    return { app: await createApp({ ...options, db }), mongo };
  } catch (error) {
    await mongo?.close();
    throw error;
  }
}

export function mongoStartupFailure(error) {
  const code = error.code ?? error.cause?.code;
  if (code === 'TELEGRAM_CLIENT_ID_INVALID') {
    return { code, message: 'Configura TELEGRAM_CLIENT_ID con el ID numérico de Telegram.' };
  }
  if (code === 'MONGODB_URI_MISSING') {
    return { code, message: 'El servidor todavía no tiene configurada la conexión a MongoDB.' };
  }
  if (error.name === 'MongoParseError' || error.name === 'MongoInvalidArgumentError') {
    return { code: 'MONGODB_URI_INVALID', message: 'La conexión a MongoDB está mal configurada.' };
  }
  if (code === 18 || code === 8000 || error.codeName === 'AuthenticationFailed') {
    return { code: 'MONGODB_AUTH_FAILED', message: 'MongoDB rechazó la autenticación del servidor.' };
  }
  if (code === 13 || error.codeName === 'Unauthorized') {
    return { code: 'MONGODB_PERMISSION_DENIED', message: 'La app necesita permisos de escritura en la base de MongoDB.' };
  }
  if (error.syscall === 'querySrv' || error.syscall === 'queryTxt') {
    return { code: 'MONGODB_DNS_FAILED', message: 'El servidor no pudo resolver la dirección de MongoDB.' };
  }
  if (error.name === 'MongoServerSelectionError') {
    return { code: 'MONGODB_UNREACHABLE', message: 'El servidor no pudo conectarse a MongoDB. Inténtalo de nuevo.' };
  }
  return { code: 'MONGODB_STARTUP_FAILED', message: 'No se pudo preparar la conexión a MongoDB.' };
}
