import { Router } from 'express';
import { z } from 'zod';
import { prisma, type Prisma } from '../db.js';
import { adminOnly } from '../lib/auth.js';

/** Audit log: who changed what and when. Admin only. */
export const auditRouter = Router();
auditRouter.use(adminOnly);

const groups: Record<string, Prisma.AuditLogWhereInput> = {
  entries: { table: 'Transaction' },
  donors: { table: 'Donor' },
  months: { table: 'Month' },
  users: { table: 'User', action: { not: 'login' } },
  logins: { action: 'login' },
  settings: { table: { in: ['Category', 'DonorGroup', 'Fund', 'Setting'] } },
};

auditRouter.get('/', async (req, res) => {
  const q = z
    .object({
      group: z.enum(['entries', 'donors', 'months', 'users', 'logins', 'settings']).optional(),
      userId: z.coerce.number().int().optional(),
      recordId: z.coerce.number().int().optional(),
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(50),
    })
    .parse(req.query);
  const where: Prisma.AuditLogWhereInput = {
    ...(q.group ? groups[q.group] : { action: { not: 'login' } }),
    ...(q.userId ? { userId: q.userId } : {}),
    ...(q.recordId ? { recordId: q.recordId } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { id: 'desc' },
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
      include: { user: { select: { id: true, name: true, role: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);
  res.json({ items, total, page: q.page, pageSize: q.pageSize });
});
