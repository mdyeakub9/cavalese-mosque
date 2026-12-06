// Tests use their own database so they never touch real data.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://mosque:change-me@localhost:5432/mosque_test';
process.env.JWT_SECRET ??= 'test-secret-test-secret-test-secret';
