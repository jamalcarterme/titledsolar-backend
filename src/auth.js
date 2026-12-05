import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { Admin } from './models.js';
import * as schemas from './schemas.js';
import { HttpError, parse, wrap } from './utils.js';

const COOKIE = 'titled_session';
const HOURS = 8;
const cookie = { httpOnly: true, secure: config.production, sameSite: 'lax', path: '/' };
// Compared against when the email is unknown, so response time does not reveal which emails exist.
const dummyHash = bcrypt.hashSync('no-such-account', 12);

/** Sets req.admin when a valid session cookie is present. Never rejects. */
export const identify = wrap(async (req, _res, next) => {
  const token = req.cookies?.[COOKIE];
  if (token) {
    let claims;
    try { claims = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }); } catch { claims = null; }
    if (claims) {
      const admin = await Admin.findById(claims.sub);
      if (admin && admin.tokenVersion === claims.v) req.admin = admin;
    }
  }
  next();
});

export const requireAdmin = (req, _res, next) => next(req.admin ? undefined : new HttpError(401, 'Please sign in'));

const session = (admin) => ({ token: 'cookie', user: { name: admin.name || 'Admin', email: admin.email } });

export const authRouter = Router();

authRouter.post('/login',
  rateLimit({ windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true, message: { message: 'Too many attempts. Try again later.' } }),
  wrap(async (req, res) => {
    const { email, password } = parse(schemas.login, req.body);
    const admin = await Admin.findOne({ email });
    const valid = await bcrypt.compare(password, admin?.passwordHash ?? dummyHash);
    if (!admin || !valid) throw new HttpError(401, 'Incorrect email or password');
    const token = jwt.sign({ sub: admin.id, v: admin.tokenVersion }, config.jwtSecret, { algorithm: 'HS256', expiresIn: `${HOURS}h` });
    res.cookie(COOKIE, token, { ...cookie, maxAge: HOURS * 3_600_000 });
    res.json(session(admin));
  }));

authRouter.get('/me', requireAdmin, (req, res) => res.json(session(req.admin)));

/** Signs out every device for this admin. */
authRouter.post('/logout', wrap(async (req, res) => {
  if (req.admin) await Admin.updateOne({ _id: req.admin.id }, { $inc: { tokenVersion: 1 } });
  res.clearCookie(COOKIE, cookie);
  res.status(204).end();
}));

export async function saveAdmin(email, password) {
  if (!email || password.length < 12) throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters');
  const passwordHash = await bcrypt.hash(password, 12);
  await Admin.findOneAndUpdate({ email }, { $set: { passwordHash }, $inc: { tokenVersion: 1 }, $setOnInsert: { _id: randomUUID(), name: 'Admin' } }, { upsert: true });
}
