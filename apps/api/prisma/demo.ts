/**
 * Fills a LOCAL database with sample donors and entries so the app can be tried out.
 * Never run this on the real server.
 *   npm run db:demo -w apps/api
 */
import 'dotenv/config';
import { prisma } from '../src/db.js';
import { hashPassword } from '../src/lib/auth.js';
import { allocatePayment, currentYm, ensureMonth, syncDonorDues } from '../src/lib/ledger.js';

if (process.env.NODE_ENV === 'production') throw new Error('Refusing to load demo data in production');

const pad = (n: number) => String(n).padStart(2, '0');
const ago = (n: number) => {
  const { year, month } = currentYm();
  const i = year * 12 + month - 1 - n;
  return { year: Math.floor(i / 12), month: (i % 12) + 1 };
};

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
  if (!admin) throw new Error('Run db:seed first');
  await prisma.user.upsert({
    where: { email: 'treasurer@example.com' }, update: {},
    create: { name: 'Hisab Rokkhok', email: 'treasurer@example.com', role: 'TREASURER', passwordHash: await hashPassword('change-me-now') },
  });

  const groups = await Promise.all(
    ['Bangladeshi community', 'Pakistani community', 'Committee'].map((name) =>
      prisma.donorGroup.upsert({ where: { name }, update: {}, create: { name } })),
  );
  const cat = async (name: string) => (await prisma.category.findFirstOrThrow({ where: { name } })).id;

  const people = [
    ['Abdul Karim', 20, 0], ['Mohammad Rahim', 30, 0], ['Shahidul Islam', 20, 2], ['Imran Hossain', 25, 0],
    ['Nasir Uddin', 20, 0], ['Faisal Ahmed', 50, 1], ['Tariq Mehmood', 20, 1], ['Bilal Chowdhury', 15, 2],
    ['Yusuf Ali', 20, 0], ['Kamal Hasan', 10, 2],
  ] as const;
  const start = ago(5);
  for (const [i, [name, eur, skip]] of people.entries()) {
    const exists = await prisma.donor.findFirst({ where: { name } });
    if (exists) continue;
    const d = await prisma.donor.create({
      data: {
        name, type: 'MONTHLY', monthlyAmountCents: eur * 100, groupId: groups[i % 3]!.id,
        phone: `+39 333 ${100 + i} ${4000 + i * 7}`, startMonth: new Date(`${start.year}-${pad(start.month)}-01T00:00:00Z`),
      },
    });
    await syncDonorDues(prisma, d.id);
    // Pays every month except the last `skip` months.
    for (let k = 5; k >= skip; k--) {
      const m = ago(k);
      const mo = await ensureMonth(prisma, m.year, m.month);
      const tx = await prisma.transaction.create({
        data: {
          kind: 'INCOME', amountCents: eur * 100, date: new Date(`${m.year}-${pad(m.month)}-${pad(3 + i)}T00:00:00Z`),
          categoryId: await cat('Monthly chanda'), donorId: d.id, method: i % 3 ? 'CASH' : 'BANK', monthId: mo.id, createdById: admin.id,
        },
      });
      await allocatePayment(prisma, tx.id, d.id, tx.amountCents);
    }
  }
  for (const name of ['Giovanni Rossi', 'Ahmed Saleh']) {
    if (!(await prisma.donor.findFirst({ where: { name } }))) await prisma.donor.create({ data: { name, type: 'ONE_TIME' } });
  }

  for (let k = 5; k >= 0; k--) {
    const m = ago(k);
    const mo = await ensureMonth(prisma, m.year, m.month);
    if (await prisma.transaction.count({ where: { monthId: mo.id, donorId: null } })) continue;
    const rows: [string, 'INCOME' | 'EXPENSE', number, number, string?][] = [
      ['Jumma collection', 'INCOME', 18500 + k * 900, 6], ['Jumma collection', 'INCOME', 21200 - k * 500, 13],
      ['Jumma collection', 'INCOME', 19800, 20], ['Rent', 'EXPENSE', 65000, 1, 'Affitto'],
      ['Electricity / Gas / Water', 'EXPENSE', 9000 + k * 1500, 9], ['Cleaning', 'EXPENSE', 4000, 15],
      ['Imam salary', 'EXPENSE', 30000, 28],
    ];
    if (k === 2) rows.push(['Eid', 'INCOME', 84000, 11, 'Eid collection'], ['Events', 'EXPENSE', 22000, 12, 'Eid food']);
    for (const [c, kind, cents, day, note] of rows) {
      await prisma.transaction.create({
        data: {
          kind, amountCents: cents, date: new Date(`${m.year}-${pad(m.month)}-${pad(Math.min(day, 28))}T00:00:00Z`),
          categoryId: await cat(c), method: kind === 'EXPENSE' && c === 'Rent' ? 'BANK' : 'CASH', note, monthId: mo.id, createdById: admin.id,
        },
      });
    }
  }
  const first = ago(5);
  await prisma.month.update({ where: { year_month: first }, data: { openingCents: 125000 } });
  console.log('Demo data loaded');
}

main().finally(() => prisma.$disconnect());
