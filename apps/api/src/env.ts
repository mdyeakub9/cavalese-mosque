import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  WEB_ORIGIN: z.string().default('http://localhost:5173'),
  /** Number of reverse proxies in front of the API (Caddy = 1, Coolify + Caddy = 2). */
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
});

export const env = schema.parse(process.env);
export const isProd = env.NODE_ENV === 'production';
