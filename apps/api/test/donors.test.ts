import { beforeEach, describe, expect, it } from 'vitest';
import { loginAs, resetDb } from './helpers.js';

beforeEach(resetDb);

describe('donors and permissions', () => {
  it('treasurer can add a monthly donor, member can only view', async () => {
    const { agent: treasurer } = await loginAs('TREASURER');
    const { agent: member } = await loginAs('MEMBER');

    const created = await treasurer
      .post('/api/donors')
      .send({ name: 'Rahim', type: 'MONTHLY', monthlyAmountCents: 2000, startMonth: '2026-11' })
      .expect(201);
    expect(created.body.monthlyAmountCents).toBe(2000);

    await member.post('/api/donors').send({ name: 'X' }).expect(403);
    const list = await member.get('/api/donors').expect(200);
    expect(list.body).toHaveLength(1);
  });

  it('monthly donor needs amount and start month', async () => {
    const { agent } = await loginAs('TREASURER');
    await agent.post('/api/donors').send({ name: 'Karim', type: 'MONTHLY' }).expect(400);
  });

  it('only admin manages groups and users', async () => {
    const { agent: treasurer } = await loginAs('TREASURER');
    const { agent: admin } = await loginAs('ADMIN');
    await treasurer.post('/api/groups').send({ name: 'Committee' }).expect(403);
    await admin.post('/api/groups').send({ name: 'Committee' }).expect(201);
    await treasurer.get('/api/users').expect(403);
    await admin
      .post('/api/users')
      .send({ name: 'New treasurer', phone: '+39 333 111 2222', role: 'TREASURER', password: 'longpassword' })
      .expect(201);
  });
});
