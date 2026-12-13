-- AlterTable
ALTER TABLE "Game" ADD COLUMN     "accentColor" TEXT,
ADD COLUMN     "platforms" TEXT[] DEFAULT ARRAY[]::TEXT[];
