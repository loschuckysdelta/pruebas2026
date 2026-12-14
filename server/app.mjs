import { createHash, randomBytes } from 'node:crypto';
import express from 'express';
import { createRemoteJWKSet, errors, jwtVerify } from 'jose';

const issuer = 'https://oauth.telegram.org';
const telegramKeys = createRemoteJWKSet(new URL(issuer + '/.well-known/jwks.json'));
const challengeLifetime = 10 * 60 * 1000;
const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
const randomToken = () => randomBytes(32).toString('base64url');
const digest = value => createHash('sha256').update(value).digest('hex');
const validToken = value => typeof value === 'string' && /^[\w-]{43}$/.test(value);
const textClaim = value => typeof value === 'string' && value.length <= 256 ? value : null;

function cookie(req, name) {
  const value = req.headers.cookie?.split(';').map(part => part.trim())
    .find(part => part.startsWith(name + '='))?.slice(name.length + 1);
  return validToken(value) ? value : null;
}

function profileClaims(claims, sharePhone) {
  let picture = null;
  if (typeof claims.picture === 'string' && claims.picture.length <= 2048) {
    const url = URL.parse(claims.picture);
    if (url?.protocol === 'https:' && !url.username && !url.password) picture = url.href;
  }
  return {
    name: textClaim(claims.name),
    firstName: textClaim(claims.given_name),
    lastName: textClaim(claims.family_name),
    username: textClaim(claims.preferred_username),
    picture,
    phone: sharePhone && typeof claims.phone_number === 'string'
      && /^\+?\d{1,15}$/.test(claims.phone_number) ? claims.phone_number : null,
  };
}

function publicAccount(user, session, botStartUrl) {
  return {
    internalId: user._id.toHexString(),
    telegramId: user.telegramId,
    ...user.profile,
    registeredAt: user.registeredAt,
    lastLoginAt: user.lastLoginAt,
    accesses: user.accesses,
    theme: user.theme ?? 'dark',
    sessionExpiresAt: session.expiresAt,
    botStartUrl,
  };
}

async function syncBotUser(url, telegramId, profile, loginAt) {
  if (!url) return;
  const numericId = Number(telegramId);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telegramId: Number.isSafeInteger(numericId) ? numericId : telegramId,
        username: profile.username || '',
        nombre: profile.firstName || 'Usuario',
        apellido: profile.lastName ?? undefined,
        fotoUrl: profile.picture ?? undefined,
        telefono: profile.phone ?? undefined,
        ultimoInicioSesion: loginAt.toISOString(),
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) console.warn('Registro del bot rechazado', { status: response.status });
  } catch {
    console.warn('No se pudo sincronizar el registro del bot.');
  }
}

function requestOrigin(req, secure) {
  const host = req.get('Host');
  if (!host || !/^(?:[a-z0-9.-]+|\[::1\])(?::\d+)?$/i.test(host)) return null;
  const url = URL.parse((secure ? 'https://' : 'http://') + host);
  if (!url || (!secure && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) return null;
  return url.origin;
}

export async function createApp({ db, secure = false, webRoot, keys = telegramKeys }) {
  const clientId = process.env.TELEGRAM_CLIENT_ID?.trim() ?? '';
  if (!/^[1-9]\d*$/.test(clientId) || !Number.isSafeInteger(Number(clientId))) {
    const error = new Error('Configura TELEGRAM_CLIENT_ID con el ID numérico de Telegram.');
    error.code = 'TELEGRAM_CLIENT_ID_INVALID';
    throw error;
  }
  const botUsername = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, '') ?? '';
  const botStartUrl = /^[a-z][a-z0-9_]{4,31}$/i.test(botUsername)
    ? `https://t.me/${botUsername}?start=web`
    : null;
  const usersApi = URL.parse(process.env.BOT_USERS_API_URL?.trim() ?? '');
  const botUsersUrl = usersApi?.protocol === 'https:' && usersApi.pathname === '/api/users'
    && !usersApi.username && !usersApi.password && !usersApi.search && !usersApi.hash ? usersApi : null;
  const adminIds = new Set((process.env.ACCOUNT_ADMIN_TELEGRAM_IDS ?? '').split(',').map(id => id.trim())
    .filter(id => /^[1-9]\d{0,19}$/.test(id)));
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    next();
  });

  const sessionCookie = secure ? '__Host-chuckys-session' : 'chuckys-session';
  const challengeCookie = secure ? '__Host-chuckys-challenge' : 'chuckys-challenge';
  const cookieOptions = { secure, httpOnly: true, sameSite: 'strict', path: '/' };
  const users = db.collection('telegramUsers');
  const challenges = db.collection('telegramChallenges');
  const privacyRequests = db.collection('accountPrivacyRequests');
  await Promise.all([
    users.createIndex({ telegramId: 1 }, { unique: true }),
    users.createIndex({ 'sessions.hash': 1 }),
    challenges.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    privacyRequests.createIndex({ telegramId: 1, kind: 1 }, {
      unique: true, partialFilterExpression: { pending: true },
    }),
  ]);

  const api = express.Router();
  app.use('/api/account', api);
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const origin = requestOrigin(req, secure);
    if (!origin || (req.method !== 'GET' && (req.get('Origin') !== origin || !req.is('application/json')))) {
      return res.status(403).json({ error: 'Solicitud no permitida.' });
    }
    next();
  });
  api.use(express.json({ limit: '12kb' }));

  api.post('/challenge', async (req, res) => {
    if (req.body?.sharePhone !== true) {
      return res.status(400).json({ error: 'Debes solicitar el permiso de teléfono para iniciar sesión.' });
    }
    const previous = cookie(req, challengeCookie);
    const binding = randomToken();
    const nonce = randomToken();
    if (previous) await challenges.deleteOne({ bindingHash: digest(previous) });
    await challenges.insertOne({
      _id: nonce,
      bindingHash: digest(binding),
      sharePhone: req.body.sharePhone,
      expiresAt: new Date(Date.now() + challengeLifetime),
    });
    res.cookie(challengeCookie, binding, { ...cookieOptions, maxAge: challengeLifetime });
    res.json({ nonce, clientId: Number(clientId), expiresIn: challengeLifetime });
  });

  api.post('/telegram', async (req, res) => {
    const binding = cookie(req, challengeCookie);
    const token = req.body?.idToken;
    const rejectLogin = () => res.status(401).json({
      error: 'No se pudo validar la autorización de Telegram. Vuelve a iniciar sesión.',
    });
    if (!binding || typeof token !== 'string') return rejectLogin();

    let claims;
    try {
      ({ payload: claims } = await jwtVerify(token, keys, {
        issuer,
        audience: clientId,
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'iat', 'sub', 'nonce'],
        maxTokenAge: '10m',
        clockTolerance: 5,
      }));
    } catch (error) {
      if (error instanceof errors.JWKSNoMatchingKey || error instanceof errors.JWTExpired
        || error instanceof errors.JWTClaimValidationFailed || error instanceof errors.JOSEAlgNotAllowed
        || error instanceof errors.JWSInvalid || error instanceof errors.JWTInvalid
        || error instanceof errors.JWSSignatureVerificationFailed) return rejectLogin();
      throw error;
    }

    const telegramId = Number.isSafeInteger(claims.id) ? String(claims.id) : claims.id;
    if (typeof telegramId !== 'string' || !/^[1-9]\d{0,19}$/.test(telegramId) || !validToken(claims.nonce)) {
      return rejectLogin();
    }
    const now = new Date();
    const challenge = await challenges.findOneAndDelete({
      _id: claims.nonce,
      bindingHash: digest(binding),
      expiresAt: { $gt: now },
    });
    if (!challenge) return rejectLogin();
    const profile = profileClaims(claims, challenge.sharePhone);
    if (!profile.phone) {
      return res.status(422).json({ error: 'Telegram no compartió un número válido. Autoriza el teléfono y vuelve a intentarlo.' });
    }

    const previousToken = cookie(req, sessionCookie);
    if (previousToken) {
      const previousHash = digest(previousToken);
      await users.updateOne({ 'sessions.hash': previousHash }, { $pull: { sessions: { hash: previousHash } } });
    }
    const sessionToken = randomToken();
    const session = { hash: digest(sessionToken), expiresAt: new Date(+now + sessionLifetime) };
    const update = {
      $setOnInsert: { registeredAt: now, theme: 'dark' },
      $set: { profile },
      $max: { lastLoginAt: now },
      $push: {
        accesses: { $each: [now], $sort: -1, $slice: 100 },
        sessions: { $each: [session], $sort: { expiresAt: -1 }, $slice: 20 },
      },
    };
    const activeAccount = { telegramId, deactivatedAt: { $exists: false } };
    let user;
    try {
      user = await users.findOneAndUpdate(activeAccount, update, { upsert: true, returnDocument: 'after' });
    } catch (error) {
      if (error.code !== 11000) throw error;
      user = await users.findOneAndUpdate(activeAccount, update, { returnDocument: 'after' });
      if (!user) return res.status(403).json({ error: 'Esta cuenta no está disponible.' });
    }
    await syncBotUser(botUsersUrl, telegramId, profile, now);
    res.clearCookie(challengeCookie, cookieOptions);
    res.cookie(sessionCookie, sessionToken, { ...cookieOptions, maxAge: sessionLifetime });
    res.json(publicAccount(user, session, botStartUrl));
  });

  api.use(async (req, res, next) => {
    const token = cookie(req, sessionCookie);
    if (!token) return res.sendStatus(401);
    const hash = digest(token);
    const selector = { hash, expiresAt: { $gt: new Date() } };
    const user = await users.findOne({ deactivatedAt: { $exists: false }, sessions: { $elemMatch: selector } });
    if (!user) return res.sendStatus(401);
    res.locals.account = user;
    res.locals.session = user.sessions.find(session => session.hash === hash);
    res.locals.owner = { _id: user._id, sessions: { $elemMatch: selector } };
    next();
  });

  api.get('/me', (req, res) => res.json(publicAccount(res.locals.account, res.locals.session, botStartUrl)));

  api.patch('/preferences', async (req, res) => {
    const theme = req.body?.theme;
    if (theme !== 'dark' && theme !== 'light') return res.sendStatus(400);
    const user = await users.findOneAndUpdate(res.locals.owner, { $set: { theme } }, { returnDocument: 'after' });
    if (!user) return res.sendStatus(401);
    res.json(publicAccount(user, res.locals.session, botStartUrl));
  });

  api.post('/logout', async (req, res) => {
    await users.updateOne(res.locals.owner, { $pull: { sessions: { hash: res.locals.session.hash } } });
    res.clearCookie(sessionCookie, cookieOptions);
    res.sendStatus(204);
  });

  function requireAdmin(req, res, next) {
    if (!adminIds.has(res.locals.account.telegramId)) return res.sendStatus(403);
    next();
  }

  api.delete('/me', (req, res) => res.sendStatus(403));

  const pendingDeletion = {
    deletionRequestedAt: { $exists: true },
    deactivatedAt: { $exists: false },
  };

  api.post('/deletion-requests', async (req, res) => {
    const { matchedCount } = await users.updateOne(
      res.locals.owner, { $min: { deletionRequestedAt: new Date() } },
    );
    res.sendStatus(matchedCount ? 204 : 401);
  });

  api.post('/privacy-requests', async (req, res) => {
    const { kind, details } = req.body ?? {};
    const description = typeof details === 'string' ? details.trim() : '';
    if ((kind !== 'privacy' && kind !== 'correction') || !description || description.length > 1000) {
      return res.status(400).json({ error: 'Indica el tipo de solicitud y describe el motivo en hasta 1000 caracteres.' });
    }
    try {
      await privacyRequests.insertOne({
        telegramId: res.locals.account.telegramId, kind, details: description, pending: true, requestedAt: new Date(),
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      return res.status(409).json({ error: 'Ya tienes una solicitud de este tipo pendiente.' });
    }
    res.sendStatus(204);
  });

  api.get('/privacy-requests', requireAdmin, async (req, res) => {
    const requests = await privacyRequests.find({ pending: true }, { projection: { _id: 0 } })
      .sort({ requestedAt: 1 }).limit(100).toArray();
    res.json(requests);
  });

  api.patch('/privacy-requests', requireAdmin, async (req, res) => {
    const { telegramId, kind, requestedAt } = req.body ?? {};
    const date = typeof requestedAt === 'string' ? new Date(requestedAt) : null;
    if (typeof telegramId !== 'string' || !/^[1-9]\d{0,19}$/.test(telegramId)
      || (kind !== 'privacy' && kind !== 'correction') || !date || !Number.isFinite(+date)) {
      return res.sendStatus(400);
    }
    const { matchedCount } = await privacyRequests.updateOne(
      { telegramId, kind, requestedAt: date, pending: true },
      { $set: { pending: false, resolvedAt: new Date(), resolvedBy: res.locals.account.telegramId } },
    );
    res.sendStatus(matchedCount ? 204 : 404);
  });

  api.get('/deletion-requests', requireAdmin, async (req, res) => {
    const requests = await users.find(pendingDeletion, {
      projection: { _id: 0, telegramId: 1, deletionRequestedAt: 1 },
    }).sort({ deletionRequestedAt: 1 }).toArray();
    res.json(requests);
  });

  api.delete('/deletion-requests', requireAdmin, async (req, res) => {
    const { telegramId, confirm } = req.body ?? {};
    if (typeof telegramId !== 'string' || !/^[1-9]\d{0,19}$/.test(telegramId) || confirm !== true) {
      return res.sendStatus(400);
    }
    if (telegramId === res.locals.account.telegramId) return res.sendStatus(403);

    const { matchedCount } = await users.updateOne(
      { telegramId, ...pendingDeletion },
      { $set: { deactivatedAt: new Date(), deactivatedBy: res.locals.account.telegramId, sessions: [] } },
    );
    res.sendStatus(matchedCount ? 204 : 404);
  });

  app.use('/api', (req, res) => res.sendStatus(404));
  if (webRoot) {
    app.get('/ad.html', (req, res, next) => {
      res.set('Content-Security-Policy', 'sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox');
      next();
    });
    app.use(express.static(webRoot, { dotfiles: 'deny' }));
    app.get(['/cuenta', '/privacidad'], (req, res) => res.sendFile('index.html', { root: webRoot }));
  }
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
      return res.status(error.status).json({ error: 'Solicitud no válida.' });
    }
    console.error('Error de cuenta', { route: req.path, type: error.name });
    const completingLogin = req.method === 'POST' && req.path === '/api/account/telegram';
    res.status(503).json({
      error: completingLogin
        ? 'No se pudo verificar o guardar el acceso con Telegram. Inténtalo de nuevo.'
        : 'El servicio de cuentas no está disponible en este momento.',
    });
  });
  return app;
}
