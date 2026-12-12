/*
  Warnings:

  - The primary key for the `NotificationSetting` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `allCategories` on the `NotificationSetting` table. All the data in the column will be lost.
  - You are about to drop the column `emailAlerts` on the `NotificationSetting` table. All the data in the column will be lost.
  - You are about to drop the column `message` on the `NotificationSetting` table. All the data in the column will be lost.
  - You are about to drop the column `pushAlerts` on the `NotificationSetting` table. All the data in the column will be lost.
  - You are about to drop the column `selectedCategories` on the `NotificationSetting` table. All the data in the column will be lost.
  - You are about to drop the column `threshold` on the `NotificationSetting` table. All the data in the column will be lost.
  - The `id` column on the `NotificationSetting` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('IN_APP', 'EMAIL', 'BROWSER');

-- CreateEnum
CREATE TYPE "NotificationFilterMode" AS ENUM ('ALL', 'SELECTED');

-- DropForeignKey
ALTER TABLE "public"."Budget" DROP CONSTRAINT "Budget_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Expense" DROP CONSTRAINT "Expense_categoryId_fkey";

-- AlterTable
ALTER TABLE "NotificationSetting" DROP CONSTRAINT "NotificationSetting_pkey",
DROP COLUMN "allCategories",
DROP COLUMN "emailAlerts",
DROP COLUMN "message",
DROP COLUMN "pushAlerts",
DROP COLUMN "selectedCategories",
DROP COLUMN "threshold",
ADD COLUMN     "browserEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "emailEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "filterMode" "NotificationFilterMode" NOT NULL DEFAULT 'ALL',
ADD COLUMN     "selectedCategoryIds" JSONB,
ADD COLUMN     "thresholdPct" INTEGER NOT NULL DEFAULT 80,
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
ADD CONSTRAINT "NotificationSetting_pkey" PRIMARY KEY ("id");

-- CreateTable
CREATE TABLE "Notification" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "categoryId" INTEGER,
    "channel" "NotificationChannel" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Notification_dedupeKey_key" ON "Notification"("dedupeKey");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
