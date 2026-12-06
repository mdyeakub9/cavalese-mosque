import { execSync } from 'node:child_process';

/** Applies migrations to the separate test database. Each test truncates tables itself. */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://mosque:change-me@localhost:5432/mosque_test';
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: { ...process.env, DATABASE_URL: url } });
}
