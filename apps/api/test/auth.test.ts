import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app, loginAs, resetDb } from './helpers.js';

beforeEach(resetDb);

describe('auth', () => {
  it('rejects wrong password', async () => {
    const { email } = await loginAs('MEMBER');
    const res = await request(app).post('/api/auth/login').send({ identifier: email, password: 'nope' });
    expect(res.status).toBe(401);
  });

  it('returns the logged in user from /me', async () => {
    const { agent } = await loginAs('TREASURER');
    const res = await agent.get('/api/auth/me').expect(200);
    expect(res.body.user.role).toBe('TREASURER');
  });

  it('blocks protected routes without a session', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });

  it('logout clears the session', async () => {
    const { agent } = await loginAs('MEMBER');
    await agent.post('/api/auth/logout').expect(200);
    await agent.get('/api/auth/me').expect(401);
  });
});
