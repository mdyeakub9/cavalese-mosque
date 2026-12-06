import { prisma, Prisma } from '../db.js';

type Tx = Prisma.TransactionClient;

/** Records who changed what. Pass the transaction client to keep it atomic with the change. */
export function audit(
  db: Tx | typeof prisma,
  entry: {
    userId?: number;
    action: string;
    table: string;
    recordId?: number;
    before?: unknown;
    after?: unknown;
  },
) {
  const json = (v: unknown) =>
    v === undefined ? undefined : (JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue);
  return db.auditLog.create({
    data: {
      userId: entry.userId,
      action: entry.action,
      table: entry.table,
      recordId: entry.recordId,
      before: json(entry.before),
      after: json(entry.after),
    },
  });
}
