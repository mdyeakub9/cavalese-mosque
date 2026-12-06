import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export const notFound = (what = 'Not found') => new HttpError(404, what);

/** Final error handler: turns thrown errors into JSON responses. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Invalid input', details: err.issues });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  const code = (err as { code?: string })?.code;
  if (code === 'P2002') return res.status(409).json({ error: 'Already exists' });
  if (code === 'P2025') return res.status(404).json({ error: 'Not found' });
  if (code === 'P2003') return res.status(409).json({ error: 'Record is in use' });
  console.error(err);
  return res.status(500).json({ error: 'Server error' });
}

export const idParam = (req: Request) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Invalid id');
  return id;
};
