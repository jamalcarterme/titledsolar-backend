import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { authRouter, identify } from './auth.js';
import { config } from './config.js';
import { router } from './routes.js';
import { HttpError } from './utils.js';

export const app = express();
app.set('trust proxy', config.trustProxy);
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: config.origins, credentials: true }));

app.get('/health', (_req, res) => res.json({ ok: true }));

/** CSRF defence: browsers send Origin on cross-site writes, so unknown origins are refused. */
app.use((req, _res, next) => {
  const origin = req.get('origin');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && !config.origins.includes(origin)) return next(new HttpError(403, 'Origin not allowed'));
  next();
});

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(identify);
app.use('/auth', authRouter);
app.use(router);

app.use((_req, _res, next) => next(new HttpError(404, 'Not found')));
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || (err.code === 11000 ? 409 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 ? 'Something went wrong' : err.code === 11000 ? 'Already exists' : err.message });
});
