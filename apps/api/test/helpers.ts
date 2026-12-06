import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma, type Role } from '../src/db.js';
import { hashPassword } from '../src/lib/auth.js';

export const app = createApp();

export async function resetDb() {
  await prisma.$executeRawUnsafe(`
    TRUNCATE "AuditLog", "DueAllocation", "MonthlyDue", "Transaction", "Month", "User", "Donor", "DonorGroup", "Category", "Fund", "Setting"
    RESTART IDENTITY CASCADE`);
  await prisma.category.createMany({
    data: [
      { name: 'Monthly chanda', kind: 'INCOME' },
      { name: 'Jumma collection', kind: 'INCOME' },
      { name: 'Rent', kind: 'EXPENSE' },
    ],
  });
  await prisma.fund.create({ data: { name: 'General' } });
}

let n = 0;
/** Creates a user with the role and returns a supertest agent logged in as them. */
export async function loginAs(role: Role) {
  n += 1;
  const email = `${role.toLowerCase()}${n}@test.local`;
  await prisma.user.create({
    data: { name: `${role} ${n}`, email, role, passwordHash: await hashPassword('password123') },
  });
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ identifier: email, password: 'password123' }).expect(200);
  return { agent, email };
}
