import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { audit } from '../lib/audit.js';
import { adminOnly, hashPassword } from '../lib/auth.js';
import { HttpError, idParam } from '../lib/http.js';

export const usersRouter = Router();
usersRouter.use(adminOnly);

const select = {
  id: true, name: true, email: true, phone: true, role: true, active: true, donorId: true, createdAt: true,
} as const;

const base = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().toLowerCase().email().nullish(),
  phone: z.string().trim().transform((p) => p.replace(/\s+/g, '')).nullish(),
  role: z.enum(['ADMIN', 'TREASURER', 'MEMBER']),
  donorId: z.number().int().positive().nullish(),
  active: z.boolean().optional(),
});

usersRouter.get('/', async (_req, res) => {
  res.json(await prisma.user.findMany({ select, orderBy: { name: 'asc' } }));
});

usersRouter.post('/', async (req, res) => {
  const body = base.extend({ password: z.string().min(8), role: base.shape.role.default('MEMBER') }).parse(req.body);
  if (!body.email && !body.phone) throw new HttpError(400, 'Email or phone is required');
  const { password, ...data } = body;
  const user = await prisma.user.create({
    data: { ...data, passwordHash: await hashPassword(password) },
    select,
  });
  await audit(prisma, { userId: req.user!.id, action: 'create', table: 'User', recordId: user.id, after: user });
  res.status(201).json(user);
});

usersRouter.patch('/:id', async (req, res) => {
  const id = idParam(req);
  const body = base.partial().extend({ password: z.string().min(8).optional() }).parse(req.body);
  if (id === req.user!.id && (body.role && body.role !== 'ADMIN' || body.active === false)) {
    throw new HttpError(400, 'You cannot remove your own admin access');
  }
  const before = await prisma.user.findUniqueOrThrow({ where: { id }, select });
  const { password, ...data } = body;
  const user = await prisma.user.update({
    where: { id },
    data: { ...data, ...(password ? { passwordHash: await hashPassword(password) } : {}) },
    select,
  });
  await audit(prisma, { userId: req.user!.id, action: 'update', table: 'User', recordId: id, before, after: user });
  res.json(user);
});
