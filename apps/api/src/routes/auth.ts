import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../db.js';
import { audit } from '../lib/audit.js';
import { checkPassword, clearSession, hashPassword, requireAuth, setSession } from '../lib/auth.js';
import { HttpError } from '../lib/http.js';
import { env } from '../env.js';

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 1000 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
});

const loginSchema = z.object({
  identifier: z.string().trim().min(3), // email or phone
  password: z.string().min(1),
});

const publicUser = { id: true, name: true, email: true, phone: true, role: true, donorId: true } as const;

authRouter.post('/login', loginLimiter, async (req, res) => {
  const { identifier, password } = loginSchema.parse(req.body);
  const isEmail = identifier.includes('@');
  const user = await prisma.user.findFirst({
    where: isEmail ? { email: identifier.toLowerCase() } : { phone: identifier.replace(/\s+/g, '') },
  });
  if (!user || !user.active || !(await checkPassword(password, user.passwordHash))) {
    throw new HttpError(401, 'Wrong email/phone or password');
  }
  setSession(res, user.id);
  await audit(prisma, { userId: user.id, action: 'login', table: 'User', recordId: user.id });
  res.json({ user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, donorId: user.donorId } });
});

authRouter.post('/logout', (_req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: publicUser });
  res.json({ user });
});

authRouter.post('/change-password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = z
    .object({ currentPassword: z.string().min(1), newPassword: z.string().min(8) })
    .parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!(await checkPassword(currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'Current password is wrong');
  }
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(newPassword) } });
  res.json({ ok: true });
});
