import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { connectApp } from './mongo.mjs';

const port = Number(process.env.PORT ?? 3000);
let mongo;
try {
  const connection = await connectApp({
    secure: process.env.HTTPS_ONLY === '1',
    webRoot: fileURLToPath(new URL('../dist/chucky-voucher/browser', import.meta.url)),
  });
  const { app } = connection;
  mongo = connection.mongo;
  const server = app.listen(port, '0.0.0.0');
  await once(server, 'listening');
  console.log(`Servidor disponible en el puerto ${port}.`);
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(async () => { await mongo.close(); }));
  }
} catch (error) {
  await mongo?.close();
  console.error('No se pudo iniciar el servidor.', error.code ?? error.name);
  process.exitCode = 1;
}
