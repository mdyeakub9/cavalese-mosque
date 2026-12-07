import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env, isProd } from './env.js';
import { requireAuth } from './lib/auth.js';
import { errorHandler } from './lib/http.js';
import { auditRouter } from './routes/audit.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { donorsRouter } from './routes/donors.js';
import { duesRouter } from './routes/dues.js';
import { lookupsRouter } from './routes/lookups.js';
import { monthsRouter } from './routes/months.js';
import { settingsRouter } from './routes/settings.js';
import { transactionsRouter } from './routes/transactions.js';
import { usersRouter } from './routes/users.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY); // behind Caddy (and Coolify)
  app.use(helmet());
  if (!isProd) app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const api = express.Router();
  api.get('/health', (_req, res) => res.json({ ok: true }));
  api.use('/auth', authRouter);
  api.use('/settings', settingsRouter);

  // Everything below needs a logged-in user.
  api.use(requireAuth);
  api.use('/', lookupsRouter);
  api.use('/donors', donorsRouter);
  api.use('/users', usersRouter);
  api.use('/transactions', transactionsRouter);
  api.use('/months', monthsRouter);
  api.use('/dues', duesRouter);
  api.use('/dashboard', dashboardRouter);
  api.use('/audit', auditRouter);

  app.use('/api', api);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);
  return app;
}
