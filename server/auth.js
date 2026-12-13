import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router } from 'express';
import { fail, text } from './input.js';

const deriveKey = promisify(scrypt);
const sessionDuration = 8 * 60 * 60 * 1000;

function cookieOptions(req) {
  return { httpOnly: true, sameSite: 'lax', secure: req.app.locals.secureCookies, path: '/api' };
}

export const auth = Router();

export function publicUser(user) {
  return { id: user.id, name: user.name };
}

export async function readSession(req, _res, next) {
  req.sessionToken = req.headers.cookie?.match(/(?:^|;\s*)session=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (req.sessionToken) {
    const data = await req.app.locals.store.readData();
    const session = data.sessions[req.sessionToken];
    if (session?.expiresAt > Date.now()) {
      req.user = data.users.find((user) => user.id === session.userId);
    }
  }
  next();
}

export function requireUser(req, _res, next) {
  if (!req.user) fail(401, 'Спочатку увійди до акаунта.');
  next();
}

function credentials(body) {
  const email = text(body.email, 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Некоректна пошта.');
  const { password } = body;
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    fail(400, 'Пароль має містити 8–128 символів.');
  }
  return { email, password };
}

function saveSession(data, oldToken, token, userId) {
  const now = Date.now();
  for (const [key, session] of Object.entries(data.sessions)) {
    if (session.expiresAt <= now) delete data.sessions[key];
  }
  delete data.sessions[oldToken];
  data.sessions[token] = { userId, expiresAt: now + sessionDuration };
}

function sendSession(req, res, user, token, status = 200) {
  res.cookie('session', token, { ...cookieOptions(req), maxAge: sessionDuration });
  res.status(status).json({ user: publicUser(user) });
}

auth.post('/register', async (req, res) => {
  const { email, password } = credentials(req.body);
  const name = text(req.body.name, 2, 80);
  const salt = randomBytes(16).toString('hex');
  const hash = (await deriveKey(password, salt, 64)).toString('hex');
  const token = randomBytes(32).toString('hex');
  const user = await req.app.locals.store.updateData((data) => {
    if (data.users.some((item) => item.email === email)) fail(409, 'Ця пошта вже зареєстрована.');
    const account = { id: randomUUID(), name, email, salt, hash };
    data.users.push(account);
    saveSession(data, req.sessionToken, token, account.id);
    return account;
  });
  sendSession(req, res, user, token, 201);
});

auth.post('/login', async (req, res) => {
  const { email, password } = credentials(req.body);
  const data = await req.app.locals.store.readData();
  const user = data.users.find((item) => item.email === email);
  if (!user) fail(401, 'Неправильна пошта або пароль.');
  const key = await deriveKey(password, user.salt, 64);
  if (!timingSafeEqual(Buffer.from(user.hash, 'hex'), key)) {
    fail(401, 'Неправильна пошта або пароль.');
  }
  const token = randomBytes(32).toString('hex');
  await req.app.locals.store.updateData((state) => {
    saveSession(state, req.sessionToken, token, user.id);
  });
  sendSession(req, res, user, token);
});

auth.get('/me', (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
});

auth.post('/logout', async (req, res) => {
  if (req.sessionToken) {
    await req.app.locals.store.updateData((data) => {
      delete data.sessions[req.sessionToken];
    });
  }
  res.clearCookie('session', cookieOptions(req));
  res.json({ ok: true });
});
