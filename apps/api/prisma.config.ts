import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // `prisma generate` (e.g. in the Docker build) works without a database, so allow it to be unset there.
    url: process.env.DATABASE_URL ?? 'postgresql://unset@localhost:5432/unset',
  },
});
