import { prisma } from "@esport/database";
import { effectiveTeamLimits } from "@/lib/limits";

export async function getRosterConstraints(teamId: string) {
  const registrations = await prisma.competitionRegistration.findMany({
    where: {
      teamId,
      status: { in: ["PENDING", "ACCEPTED", "WAITLISTED"] },
      competition: { status: { notIn: ["FINISHED", "CANCELLED"] } },
    },
    include: { competition: { include: { gameMode: true } } },
  });

  let minTotal = 0;
  let maxTotal = Number.POSITIVE_INFINITY;
  let maxSubstitutes: number | null = null;

  for (const r of registrations) {
    const l = effectiveTeamLimits(r.competition.gameMode, r.competition);
    minTotal = Math.max(minTotal, l.minTotal);
    maxTotal = Math.min(maxTotal, l.maxTotal);
    if (l.maxSubstitutes !== null) {
      maxSubstitutes =
        maxSubstitutes === null
          ? l.maxSubstitutes
          : Math.min(maxSubstitutes, l.maxSubstitutes);
    }
  }

  return { minTotal, maxTotal, maxSubstitutes };
}