import { beforeEach, describe, expect, it } from 'vitest';
import { currentYm } from '../src/lib/ledger.js';
import { loginAs, resetDb } from './helpers.js';

beforeEach(resetDb);

const pad = (n: number) => String(n).padStart(2, '0');
/** Year/month n months before now. */
function ago(n: number) {
  const { year, month } = currentYm();
  const idx = year * 12 + (month - 1) - n;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}
const ym = (x: { year: number; month: number }) => `${x.year}-${pad(x.month)}`;
const day = (x: { year: number; month: number }, d = 10) => `${ym(x)}-${pad(d)}`;

describe('ledger', () => {
  it('spreads a payment over the oldest unpaid months and shows the rest as baki', async () => {
    const { agent } = await loginAs('TREASURER');
    const donor = (
      await agent.post('/api/donors').send({ name: 'Rahim', type: 'MONTHLY', monthlyAmountCents: 2000, startMonth: ym(ago(2)) })
    ).body;

    // 3 months owed (2 months ago, last month, this month) = 60 EUR
    let unpaid = (await agent.get('/api/dues/unpaid')).body;
    expect(unpaid.donors[0].months).toHaveLength(3);
    expect(unpaid.totalDueCents).toBe(6000);

    // Pay 50 EUR: 2 months fully, third month partial (10 EUR left)
    await agent
      .post('/api/transactions')
      .send({ kind: 'INCOME', amountCents: 5000, date: day(ago(0)), categoryId: 1, donorId: donor.id })
      .expect(201);
    unpaid = (await agent.get('/api/dues/unpaid')).body;
    expect(unpaid.donors[0].months).toEqual([{ ...ago(0), dueCents: 1000, status: 'PARTIAL' }]);

    // Deleting the payment brings the debt back
    const list = (await agent.get('/api/transactions')).body;
    await agent.delete(`/api/transactions/${list.items[0].id}`).expect(200);
    unpaid = (await agent.get('/api/dues/unpaid')).body;
    expect(unpaid.totalDueCents).toBe(6000);
  });

  it('advance payment covers future months', async () => {
    const { agent } = await loginAs('TREASURER');
    const donor = (
      await agent.post('/api/donors').send({ name: 'Karim', type: 'MONTHLY', monthlyAmountCents: 1000, startMonth: ym(ago(0)) })
    ).body;
    const tx = (
      await agent.post('/api/transactions').send({ kind: 'INCOME', amountCents: 3000, date: day(ago(0)), categoryId: 1, donorId: donor.id })
    ).body;
    expect(tx.allocations).toHaveLength(3);
    expect((await agent.get('/api/dues/unpaid')).body.donors).toHaveLength(0);
  });

  it('closing locks the month and carries the balance forward', async () => {
    const { agent: treasurer } = await loginAs('TREASURER');
    const { agent: admin } = await loginAs('ADMIN');
    const last = ago(1);
    const now = ago(0);

    await treasurer.post('/api/transactions').send({ kind: 'INCOME', amountCents: 10000, date: day(last), categoryId: 2 }).expect(201);
    await treasurer.post('/api/transactions').send({ kind: 'EXPENSE', amountCents: 4000, date: day(last), categoryId: 3 }).expect(201);
    await admin.patch(`/api/months/${last.year}/${last.month}/opening`).send({ openingCents: 500 }).expect(200);

    const closed = (await treasurer.post(`/api/months/${last.year}/${last.month}/close`).send({ cashCountedCents: 6500 }).expect(200)).body;
    expect(closed.closingCents).toBe(6500);

    // Locked
    await treasurer.post('/api/transactions').send({ kind: 'INCOME', amountCents: 100, date: day(last), categoryId: 2 }).expect(409);

    // This month opens with last month's closing
    const cur = (await treasurer.get(`/api/months/${now.year}/${now.month}`)).body;
    expect(cur.openingCents).toBe(6500);

    // Treasurer cannot reopen; admin can with a reason
    await treasurer.post(`/api/months/${last.year}/${last.month}/reopen`).send({ reason: 'mistake' }).expect(403);
    await admin.post(`/api/months/${last.year}/${last.month}/reopen`).send({ reason: 'wrong amount' }).expect(200);
    await treasurer.post('/api/transactions').send({ kind: 'INCOME', amountCents: 100, date: day(last), categoryId: 2 }).expect(201);
  });

  it('months must be closed in order', async () => {
    const { agent } = await loginAs('TREASURER');
    const a = ago(2);
    const b = ago(1);
    await agent.post('/api/transactions').send({ kind: 'INCOME', amountCents: 100, date: day(a), categoryId: 2 }).expect(201);
    await agent.post('/api/transactions').send({ kind: 'INCOME', amountCents: 100, date: day(b), categoryId: 2 }).expect(201);
    await agent.post(`/api/months/${b.year}/${b.month}/close`).send({}).expect(409);
    await agent.post(`/api/months/${a.year}/${a.month}/close`).send({}).expect(200);
    await agent.post(`/api/months/${b.year}/${b.month}/close`).send({}).expect(200);
  });

  it('members can view the dashboard but not add entries', async () => {
    const { agent } = await loginAs('MEMBER');
    const dash = (await agent.get('/api/dashboard').expect(200)).body;
    expect(dash.chart).toHaveLength(12);
    await agent.post('/api/transactions').send({ kind: 'INCOME', amountCents: 100, date: day(ago(0)), categoryId: 2 }).expect(403);
  });
});
