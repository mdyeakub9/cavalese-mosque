import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { audit } from '../lib/audit.js';
import { adminOnly } from '../lib/auth.js';
import { idParam } from '../lib/http.js';

/** Categories, donor groups and funds: everyone reads, admin manages. */
export const lookupsRouter = Router();

const kind = z.enum(['INCOME', 'EXPENSE']);

lookupsRouter.get('/categories', async (req, res) => {
  const k = kind.optional().parse(req.query.kind);
  res.json(await prisma.category.findMany({ where: k ? { kind: k } : {}, orderBy: [{ kind: 'asc' }, { name: 'asc' }] }));
});
lookupsRouter.post('/categories', adminOnly, async (req, res) => {
  const data = z.object({ name: z.string().trim().min(1), kind }).parse(req.body);
  const row = await prisma.category.create({ data });
  await audit(prisma, { userId: req.user!.id, action: 'create', table: 'Category', recordId: row.id, after: row });
  res.status(201).json(row);
});
lookupsRouter.patch('/categories/:id', adminOnly, async (req, res) => {
  const id = idParam(req);
  const data = z.object({ name: z.string().trim().min(1), active: z.boolean() }).partial().parse(req.body);
  const row = await prisma.category.update({ where: { id }, data });
  await audit(prisma, { userId: req.user!.id, action: 'update', table: 'Category', recordId: id, after: row });
  res.json(row);
});

lookupsRouter.get('/groups', async (_req, res) => {
  const groups = await prisma.donorGroup.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { donors: true } } },
  });
  res.json(groups.map(({ _count, ...g }) => ({ ...g, donorCount: _count.donors })));
});
lookupsRouter.post('/groups', adminOnly, async (req, res) => {
  const data = z.object({ name: z.string().trim().min(1), description: z.string().trim().nullish() }).parse(req.body);
  const row = await prisma.donorGroup.create({ data });
  await audit(prisma, { userId: req.user!.id, action: 'create', table: 'DonorGroup', recordId: row.id, after: row });
  res.status(201).json(row);
});
lookupsRouter.patch('/groups/:id', adminOnly, async (req, res) => {
  const id = idParam(req);
  const data = z.object({ name: z.string().trim().min(1), description: z.string().trim().nullish() }).partial().parse(req.body);
  const row = await prisma.donorGroup.update({ where: { id }, data });
  await audit(prisma, { userId: req.user!.id, action: 'update', table: 'DonorGroup', recordId: id, after: row });
  res.json(row);
});
lookupsRouter.delete('/groups/:id', adminOnly, async (req, res) => {
  const id = idParam(req);
  const row = await prisma.donorGroup.delete({ where: { id } });
  await audit(prisma, { userId: req.user!.id, action: 'delete', table: 'DonorGroup', recordId: id, before: row });
  res.json({ ok: true });
});

lookupsRouter.get('/funds', async (_req, res) => {
  res.json(await prisma.fund.findMany({ orderBy: { id: 'asc' } }));
});
lookupsRouter.post('/funds', adminOnly, async (req, res) => {
  const data = z.object({ name: z.string().trim().min(1) }).parse(req.body);
  const row = await prisma.fund.create({ data });
  await audit(prisma, { userId: req.user!.id, action: 'create', table: 'Fund', recordId: row.id, after: row });
  res.status(201).json(row);
});
lookupsRouter.patch('/funds/:id', adminOnly, async (req, res) => {
  const id = idParam(req);
  const data = z.object({ name: z.string().trim().min(1), active: z.boolean() }).partial().parse(req.body);
  const row = await prisma.fund.update({ where: { id }, data });
  await audit(prisma, { userId: req.user!.id, action: 'update', table: 'Fund', recordId: id, after: row });
  res.json(row);
});
