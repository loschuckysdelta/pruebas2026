import { connectApp } from '../server/mongo.mjs';

let connection;

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const action = url.pathname === '/api/account'
    ? url.searchParams.get('accountAction')
    : /^\/api\/account\/([a-z-]+)\/?$/.exec(url.pathname)?.[1];

  if (!action || !/^[a-z-]+$/.test(action)) {
    res.statusCode = 404;
    res.end();
    return;
  }

  let app;
  try {
    connection ??= connectApp({ secure: process.env.VERCEL_ENV !== 'development' }).catch(error => {
      connection = undefined;
      throw error;
    });
    ({ app } = await connection);
  } catch (error) {
    console.error('MongoDB no disponible.', error.code ?? error.name);
    res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ error: 'Servicio temporalmente no disponible.' }));
    return;
  }

  req.url = '/api/account/' + action;
  app(req, res);
}
