-- CreateIndex
CREATE INDEX "Competition_visibility_status_createdAt_idx" ON "Competition"("visibility", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Match_status_scheduledAt_idx" ON "Match"("status", "scheduledAt");

-- CreateIndex
CREATE INDEX "Team_createdAt_idx" ON "Team"("createdAt");
