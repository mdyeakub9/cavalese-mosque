-- DropForeignKey
ALTER TABLE "MonthlyDue" DROP CONSTRAINT "MonthlyDue_monthId_fkey";

-- DropIndex
DROP INDEX "MonthlyDue_donorId_monthId_key";

-- AlterTable
ALTER TABLE "Month" ADD COLUMN     "cashCountedCents" INTEGER,
ADD COLUMN     "note" TEXT;

-- AlterTable
ALTER TABLE "MonthlyDue" DROP COLUMN "monthId",
ADD COLUMN     "month" INTEGER NOT NULL,
ADD COLUMN     "year" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "DueAllocation" (
    "id" SERIAL NOT NULL,
    "transactionId" INTEGER NOT NULL,
    "dueId" INTEGER NOT NULL,
    "cents" INTEGER NOT NULL,

    CONSTRAINT "DueAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DueAllocation_transactionId_idx" ON "DueAllocation"("transactionId");

-- CreateIndex
CREATE INDEX "DueAllocation_dueId_idx" ON "DueAllocation"("dueId");

-- CreateIndex
CREATE INDEX "MonthlyDue_year_month_status_idx" ON "MonthlyDue"("year", "month", "status");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyDue_donorId_year_month_key" ON "MonthlyDue"("donorId", "year", "month");

-- AddForeignKey
ALTER TABLE "DueAllocation" ADD CONSTRAINT "DueAllocation_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DueAllocation" ADD CONSTRAINT "DueAllocation_dueId_fkey" FOREIGN KEY ("dueId") REFERENCES "MonthlyDue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

