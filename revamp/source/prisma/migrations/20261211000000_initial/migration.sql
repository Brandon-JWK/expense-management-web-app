-- Initial schema for a new, empty expense database. The IDs are supplied by Prisma
-- or the client. The composite keys keep category references within one account.
CREATE TABLE "User" (
    "id" TEXT PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX "User_email_key" ON "User" ("email");

CREATE TABLE "Session" (
    "digest" TEXT PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId")
        REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Session_expires_idx" ON "Session" ("expires");

CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    PRIMARY KEY ("userId", "id"),
    CONSTRAINT "Category_userId_fkey" FOREIGN KEY ("userId")
        REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Category_userId_name_key" ON "Category" ("userId", "name");

CREATE TABLE "Budget" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "cents" INTEGER NOT NULL CHECK ("cents" BETWEEN 1 AND 999999999),
    "period" TEXT NOT NULL CHECK ("period" IN ('daily', 'weekly', 'monthly', 'yearly')),
    PRIMARY KEY ("userId", "id"),
    CONSTRAINT "Budget_userId_fkey" FOREIGN KEY ("userId")
        REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Budget_userId_categoryId_fkey" FOREIGN KEY ("userId", "categoryId")
        REFERENCES "Category" ("userId", "id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Budget_userId_categoryId_key" ON "Budget" ("userId", "categoryId");

CREATE TABLE "Expense" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "cents" INTEGER NOT NULL CHECK ("cents" BETWEEN 1 AND 999999999),
    "date" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    PRIMARY KEY ("userId", "id"),
    CONSTRAINT "Expense_userId_fkey" FOREIGN KEY ("userId")
        REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Expense_userId_categoryId_fkey" FOREIGN KEY ("userId", "categoryId")
        REFERENCES "Category" ("userId", "id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "Expense_userId_deletedAt_date_idx" ON "Expense" ("userId", "deletedAt", "date");
