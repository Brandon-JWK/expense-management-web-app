-- AlterTable
ALTER TABLE "User" ADD COLUMN     "profile_picture_url" TEXT,
ADD COLUMN     "theme_preference" TEXT DEFAULT 'light',
ADD COLUMN     "username" TEXT;
