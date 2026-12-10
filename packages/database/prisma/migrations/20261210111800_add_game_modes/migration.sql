/*
  Warnings:

  - You are about to drop the column `playersPerTeam` on the `Game` table. All the data in the column will be lost.
  - Added the required column `gameModeId` to the `Team` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Game" DROP COLUMN "playersPerTeam";

-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "gameModeId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "GameMode" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "minTeamSize" INTEGER NOT NULL,
    "maxTeamSize" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "GameMode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GameMode_gameId_slug_key" ON "GameMode"("gameId", "slug");

-- CreateIndex
CREATE INDEX "Team_gameModeId_idx" ON "Team"("gameModeId");

-- AddForeignKey
ALTER TABLE "GameMode" ADD CONSTRAINT "GameMode_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_gameModeId_fkey" FOREIGN KEY ("gameModeId") REFERENCES "GameMode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
