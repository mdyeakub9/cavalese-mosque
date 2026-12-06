import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { env, isProd } from '../env.js';
import { prisma, type Role } from '../db.js';
import { HttpError } from './http.js';

export const COOKIE = 'mosque_session';
const MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days

export type AuthUser = { id: number; name: string; role: Role };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const checkPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export function setSession(res: Response, userId: number) {
  const token = jwt.sign({ sub: String(userId) }, env.JWT_SECRET, { expiresIn: MAX_AGE_SEC });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: MAX_AGE_SEC * 1000,
    path: '/',
  });
}

export const clearSession = (res: Response) => res.clearCookie(COOKIE, { path: '/' });

/** Loads the logged-in user from the session cookie. Rejects with 401 if missing. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[COOKIE];
    if (!token) throw new HttpError(401, 'Not logged in');
    let sub: string;
    try {
      sub = String((jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload).sub);
    } catch {
      throw new HttpError(401, 'Session expired');
    }
    const user = await prisma.user.findUnique({
      where: { id: Number(sub) },
      select: { id: true, name: true, role: true, active: true },
    });
    if (!user || !user.active) throw new HttpError(401, 'Not logged in');
    req.user = { id: user.id, name: user.name, role: user.role };
    next();
  } catch (e) {
    next(e);
  }
}

/** Allows only the given roles. Use after requireAuth. */
export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new HttpError(403, 'You do not have permission for this'));
    }
    next();
  };

/** Admin and treasurer can write financial data. */
export const canWrite = requireRole('ADMIN', 'TREASURER');
export const adminOnly = requireRole('ADMIN');
