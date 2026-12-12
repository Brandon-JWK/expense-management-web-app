/*
  Warnings:

  - You are about to drop the column `budget` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `budgetAlertEnabled` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `budgetAlertThreshold` on the `User` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "public"."Budget_userId_key";

-- DropIndex
DROP INDEX "public"."Expense_date_idx";

-- DropIndex
DROP INDEX "public"."Expense_userId_idx";

-- AlterTable
ALTER TABLE "Expense" ALTER COLUMN "categoryId" SET DEFAULT 1,
ALTER COLUMN "date" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "budget",
DROP COLUMN "budgetAlertEnabled",
DROP COLUMN "budgetAlertThreshold";
