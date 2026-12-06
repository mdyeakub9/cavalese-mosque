import { Router } from 'express';
import { z } from 'zod';
import { prisma, type Prisma } from '../db.js';
import { audit } from '../lib/audit.js';
import { adminOnly, requireAuth } from '../lib/auth.js';

export const settingsRouter = Router();

const getSettings = () =>
  prisma.setting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

/** Public: mosque name and landing content (no financial data). */
settingsRouter.get('/public', async (_req, res) => {
  const s = await getSettings();
  res.json({ mosqueName: s.mosqueName, currency: s.currency, data: s.data });
});

settingsRouter.get('/', requireAuth, async (_req, res) => {
  res.json(await getSettings());
});

settingsRouter.patch('/', requireAuth, adminOnly, async (req, res) => {
  const body = z
    .object({
      mosqueName: z.string().trim().min(1),
      currency: z.string().length(3),
      data: z.record(z.string(), z.unknown()),
    })
    .partial()
    .parse(req.body);
  const before = await getSettings();
  const after = await prisma.setting.update({
    where: { id: 1 },
    data: { ...body, data: body.data as Prisma.InputJsonValue | undefined },
  });
  await audit(prisma, { userId: req.user!.id, action: 'update', table: 'Setting', recordId: 1, before, after });
  res.json(after);
});
