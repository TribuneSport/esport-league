-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "nextMatchId" TEXT,
ADD COLUMN     "nextSlot" "GoalSide";

-- CreateIndex
CREATE INDEX "Match_nextMatchId_idx" ON "Match"("nextMatchId");

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_nextMatchId_fkey" FOREIGN KEY ("nextMatchId") REFERENCES "Match"("id") ON DELETE SET NULL ON UPDATE CASCADE;
