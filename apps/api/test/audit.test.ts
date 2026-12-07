import { beforeEach, describe, expect, it } from 'vitest';
import { loginAs, resetDb } from './helpers.js';

beforeEach(resetDb);

describe('audit log', () => {
  it('records entries with who did it, and only admin can read it', async () => {
    const { agent: treasurer } = await loginAs('TREASURER');
    const { agent: admin } = await loginAs('ADMIN');
    const d = new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    const tx = (await treasurer.post('/api/transactions').send({ kind: 'INCOME', amountCents: 1500, date, categoryId: 2 }).expect(201)).body;
    await treasurer.patch(`/api/transactions/${tx.id}`).send({ amountCents: 2000 }).expect(200);
    await treasurer.delete(`/api/transactions/${tx.id}`).expect(200);

    await treasurer.get('/api/audit').expect(403);
    const log = (await admin.get('/api/audit?group=entries').expect(200)).body;
    expect(log.items.map((i: { action: string }) => i.action)).toEqual(['delete', 'update', 'create']);
    expect(log.items[1].user.name).toMatch(/TREASURER/);
    expect(log.items[1].before.amountCents).toBe(1500);
    expect(log.items[1].after.amountCents).toBe(2000);

    const logins = (await admin.get('/api/audit?group=logins').expect(200)).body;
    expect(logins.total).toBe(2);
  });
});
