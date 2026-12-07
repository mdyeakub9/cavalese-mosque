/**
 * Seeds default categories, funds and the first admin user.
 * Safe to run more than once.
 * Dev: npm run db:seed -w apps/api   Server: docker compose exec api node dist/seed.js
 */
import 'dotenv/config';
import { prisma } from './db.js';
import { hashPassword } from './lib/auth.js';

const income = ['Jumma collection', 'Monthly chanda', 'One-time donation', 'Ramadan / Zakat / Fitra', 'Eid', 'Other income'];
const expense = ['Rent', 'Electricity / Gas / Water', 'Imam salary', 'Cleaning', 'Maintenance', 'Events', 'Other expense'];
const funds = ['General'];

async function main() {
  for (const name of income) {
    await prisma.category.upsert({ where: { name_kind: { name, kind: 'INCOME' } }, update: {}, create: { name, kind: 'INCOME' } });
  }
  for (const name of expense) {
    await prisma.category.upsert({ where: { name_kind: { name, kind: 'EXPENSE' } }, update: {}, create: { name, kind: 'EXPENSE' } });
  }
  for (const name of funds) {
    await prisma.fund.upsert({ where: { name }, update: {}, create: { name } });
  }
  await prisma.setting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (email && password) {
    const exists = await prisma.user.findUnique({ where: { email } });
    if (!exists) {
      await prisma.user.create({
        data: {
          name: process.env.SEED_ADMIN_NAME || 'Admin',
          email,
          role: 'ADMIN',
          passwordHash: await hashPassword(password),
        },
      });
      console.log(`Created admin user ${email}`);
    }
  } else {
    console.log('SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set, skipping admin user');
  }
  console.log('Seed done');
}

main().finally(() => prisma.$disconnect());
