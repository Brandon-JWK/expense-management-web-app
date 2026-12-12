'use strict';
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const express = require('express');
const { read, change, RequestError } = require('./models/ledgerStore');
const Ledger = require('./public/ledger');
const scrypt = promisify(crypto.scrypt);
const hash = token => crypto.createHash('sha256').update(token).digest('hex');
const cookieOptions = { httpOnly: true, sameSite: 'strict', path: '/api' };
const lifetime = 7 * 24 * 60 * 60 * 1000;
const derive = (pw, salt) => scrypt(pw, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64*1024*1024 });

function createApp(db = null) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    });
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(req.get('host') || '')) return res.sendStatus(403);
    next();
  });
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method !== 'GET' && (!req.is('application/json') ||
        (req.get('origin') && req.get('origin') !== 'http://' + req.get('host')))) {
      return next(new RequestError(403, 'Use this application to make changes.'));
    }
    next();
  }, express.json({ limit: '12kb' }));
  const route = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
  async function session(req) {
    const token = /(?:^|;\s*)expenseSession=([a-f0-9]{64})(?:;|$)/.exec(req.get('cookie') || '')?.[1];
    if (!db || !token) return null;
    return db.session.findFirst({
      where: { digest: hash(token), expires: { gt: new Date() } },
      select: { userId: true, digest: true, user: { select: { email: true } } }
    });
  }
  async function snapshot(userId) {
    return db.$transaction(tx => read(tx, userId), { isolationLevel: 'RepeatableRead' });
  }
  app.get('/api/session', route(async (req, res) => {
    const current = await session(req);
    if (!current) return res.json({ accounts: !!db, user: null });
    res.json({ accounts: true, user: current.user.email, state: await snapshot(current.userId) });
  }));
  app.use('/api', (req, res, next) => db ? next() : next(new RequestError(503, 'Database accounts are disabled.')));
  let attempts = [];
  app.post(['/api/register', '/api/login'], route(async (req, res) => {
    attempts = attempts.filter(at => at > Date.now() - 60000);
    if (attempts.length >= 12) throw new RequestError(429, 'Please wait a minute and try again.');
    attempts.push(Date.now());
    const { email: raw, password } = req.body;
    const email = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== 'string' || password.length < 12 || password.length > 128) {
      throw new RequestError(400, 'Use a valid email and a password of 12 to 128 characters.');
    }
    let user;
    if (req.path === '/api/register') {
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = salt + ':' + (await derive(password, salt)).toString('hex');
      user = await db.user.create({
        data: { email, passwordHash, categories: { create: Ledger.empty().categories } }
      });
    } else {
      user = await db.user.findUnique({ where: { email } });
      const [salt, stored] = user?.passwordHash.split(':') || ['missing', ''];
      const candidate = await derive(password, salt);
      if (!user || !crypto.timingSafeEqual(candidate, Buffer.from(stored, 'hex'))) {
        throw new RequestError(401, 'Email or password is incorrect.');
      }
    }
    const token = crypto.randomBytes(32).toString('hex');
    const prior = await session(req);
    await db.session.deleteMany({ where: { OR: [
      { expires: { lte: new Date() } }, ...(prior ? [{ digest: prior.digest }] : [])
    ] } });
    await db.session.create({ data: {
      userId: user.id, digest: hash(token), expires: new Date(Date.now() + lifetime)
    } });
    const state = await snapshot(user.id);
    res.cookie('expenseSession', token, { ...cookieOptions, maxAge: lifetime });
    res.json({ user: email, state });
  }));
  app.post('/api/logout', route(async (req, res) => {
    const current = await session(req);
    if (current) await db.session.deleteMany({ where: { digest: current.digest } });
    res.clearCookie('expenseSession', cookieOptions).json({ user: null });
  }));
  app.post('/api/change', route(async (req, res) => {
    const current = await session(req);
    if (!current) throw new RequestError(401, 'Session expired. Reload and sign in.');
    if (req.body.workspace !== current.user.email) {
      throw new RequestError(409, 'Account changed in another tab. Reload before saving.');
    }
    const state = await change(db, current.userId, req.body.version, req.body.operation);
    res.json({ state });
  }));
  app.use(express.static(path.join(__dirname, 'public')));
  app.use((err, req, res, next) => {
    if (err instanceof RequestError) return res.status(err.status).json({ error: err.message });
    if (err.code === 'P2002') return res.status(409).json({ error: 'Already exists. Try signing in or editing the existing item.' });
    if (err.type === 'entity.too.large' || err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid request.' });
    }
    res.status(500).json({ error: 'Could not reach the database. Please retry.' });
  });
  return app;
}
if (require.main === module) {
  const db = require('./models/prismaClient')();
  const server = createApp(db).listen(Number(process.env.PORT || 3180), '127.0.0.1', () => {
    console.log('Expense Management Web App running at http://127.0.0.1:' + server.address().port);
  });
}
module.exports = createApp;
