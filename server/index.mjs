import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';
import { createApp } from './app.mjs';

const port = Number(process.env.PORT ?? 3000);
const appUrl = new URL(process.env.APP_ORIGIN ?? `http://localhost:${port}`);
if (appUrl.protocol !== 'https:'
  && (appUrl.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(appUrl.hostname))) {
  throw new Error('APP_ORIGIN debe usar HTTPS, salvo en localhost.');
}
const uri = process.env.MONGODB_URI?.trim();
if (!uri) throw new Error('Configura MONGODB_URI en el entorno o en el archivo .env.');

let mongo;
try {
  mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  await mongo.connect();
  const app = await createApp({
    db: mongo.db(process.env.MONGODB_DB?.trim() || undefined),
    origin: appUrl.origin,
    webRoot: fileURLToPath(new URL('../dist/chucky-voucher/browser', import.meta.url)),
  });
  const server = app.listen(port, '0.0.0.0');
  await once(server, 'listening');
  console.log(`Servidor disponible en el puerto ${port}.`);
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(async () => { await mongo.close(); }));
  }
} catch (error) {
  await mongo?.close();
  console.error('No se pudo iniciar el servidor con MongoDB. Revisa la URI, el acceso de red y los permisos.', error.name);
  process.exitCode = 1;
}
