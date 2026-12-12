-- =============================
-- 20251203163919_fix_user_model
-- FINAL Prisma-safe migration
-- =============================

-- =============================
-- AlterTable: User
-- =============================
ALTER TABLE "User"
ADD COLUMN IF NOT EXISTS "budget" DOUBLE PRECISION;

ALTER TABLE "User"
ADD COLUMN IF NOT EXISTS "budgetAlertEnabled" BOOLEAN;

ALTER TABLE "User"
ADD COLUMN IF NOT EXISTS "budgetAlertThreshold" DOUBLE PRECISION;

UPDATE "User"
SET
  "budgetAlertEnabled" = COALESCE("budgetAlertEnabled", true),
  "budgetAlertThreshold" = COALESCE("budgetAlertThreshold", 80.0);

ALTER TABLE "User"
ALTER COLUMN "budgetAlertEnabled" SET NOT NULL;

ALTER TABLE "User"
ALTER COLUMN "budgetAlertThreshold" SET NOT NULL;

-- =============================
-- AlterTable: Expense
-- =============================
ALTER TABLE "Expense" DROP COLUMN IF EXISTS "category";
ALTER TABLE "Expense" DROP COLUMN IF EXISTS "expenseDate";
ALTER TABLE "Expense" DROP COLUMN IF EXISTS "updatedAt";

ALTER TABLE "Expense"
ADD COLUMN IF NOT EXISTS "categoryId" INTEGER;

ALTER TABLE "Expense"
ADD COLUMN IF NOT EXISTS "date" TIMESTAMP(3);

UPDATE "Expense"
SET
  "categoryId" = COALESCE("categoryId", 0),
  "date" = COALESCE("date", CURRENT_TIMESTAMP);

ALTER TABLE "Expense"
ALTER COLUMN "categoryId" SET NOT NULL;

ALTER TABLE "Expense"
ALTER COLUMN "date" SET NOT NULL;

ALTER TABLE "Expense"
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(65,30);

-- =============================
-- CreateTable: BudgetAlert
-- =============================
CREATE TABLE IF NOT EXISTS "BudgetAlert" (
    "id" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "threshold" DOUBLE PRECISION NOT NULL DEFAULT 80.0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BudgetAlert_pkey" PRIMARY KEY ("id")
);

-- =============================
-- CreateTable: NotificationSetting
-- =============================
CREATE TABLE IF NOT EXISTS "NotificationSetting" (
    "id" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "emailAlerts" BOOLEAN NOT NULL DEFAULT true,
    "pushAlerts" BOOLEAN NOT NULL DEFAULT true,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "threshold" DOUBLE PRECISION NOT NULL DEFAULT 80.0,
    "allCategories" BOOLEAN NOT NULL DEFAULT true,
    "selectedCategories" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "NotificationSetting_pkey" PRIMARY KEY ("id")
);

-- =============================
-- CreateTable: Budget
-- =============================
CREATE TABLE IF NOT EXISTS "Budget" (
    "id" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "period" TEXT NOT NULL DEFAULT 'monthly',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Budget_pkey" PRIMARY KEY ("id")
);

-- =============================
-- Indexes
-- =============================
CREATE UNIQUE INDEX IF NOT EXISTS "BudgetAlert_userId_key"
ON "BudgetAlert"("userId");

CREATE UNIQUE INDEX IF NOT EXISTS "NotificationSetting_userId_key"
ON "NotificationSetting"("userId");

CREATE INDEX IF NOT EXISTS "Expense_userId_idx"
ON "Expense"("userId");

CREATE INDEX IF NOT EXISTS "Expense_date_idx"
ON "Expense"("date");

CREATE UNIQUE INDEX IF NOT EXISTS "Budget_userId_key"
ON "Budget"("userId");

-- =============================
-- Foreign Keys (SAFE)
-- =============================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BudgetAlert_userId_fkey'
  ) THEN
    ALTER TABLE "BudgetAlert"
    ADD CONSTRAINT "BudgetAlert_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'NotificationSetting_userId_fkey'
  ) THEN
    ALTER TABLE "NotificationSetting"
    ADD CONSTRAINT "NotificationSetting_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Expense_userId_fkey'
  ) THEN
    ALTER TABLE "Expense"
    ADD CONSTRAINT "Expense_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Budget_userId_fkey'
  ) THEN
    ALTER TABLE "Budget"
    ADD CONSTRAINT "Budget_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
