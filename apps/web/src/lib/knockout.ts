import { prisma, Prisma } from "@esport/database";
import { matchLabel, notifyTeams } from "@/lib/notifications";

type Scored = {
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeScore: number | null;
  awayScore: number | null;
};

function winnerId(m: Scored): string | null {
  if (!m.homeTeamId || !m.awayTeamId) return null;
  if (m.homeScore === null || m.awayScore === null) return null;
  if (m.homeScore === m.awayScore) return null;
  return m.homeScore > m.awayScore ? m.homeTeamId : m.awayTeamId;
}

// Vérifie qu'un résultat (nouveau ou corrigé) peut être enregistré sans casser le tour suivant.
export async function checkWinnerChange(
  matchId: string,
  homeScore: number,
  awayScore: number,
): Promise<string | null> {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    select: {
      homeTeamId: true,
      awayTeamId: true,
      nextMatchId: true,
      nextSlot: true,
    },
  });
  if (!match || !match.nextMatchId || !match.nextSlot) return null;

  const winner = winnerId({
    homeTeamId: match.homeTeamId,
    awayTeamId: match.awayTeamId,
    homeScore,
    awayScore,
  });
  if (!winner) return "Un match à élimination directe doit avoir un vainqueur.";

  const next = await prisma.match.findUnique({
    where: { id: match.nextMatchId },
    select: { homeTeamId: true, awayTeamId: true, status: true },
  });
  if (!next) return null;

  const current = match.nextSlot === "HOME" ? next.homeTeamId : next.awayTeamId;
  if (current && current !== winner && !["TO_SCHEDULE", "SCHEDULED"].includes(next.status)) {
    return "Le tour suivant est déjà engagé : le vainqueur de ce match ne peut plus être changé.";
  }
  return null;
}

// Place le vainqueur d'un match validé dans le match du tour suivant.
export async function advanceWinner(matchId: string): Promise<void> {
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match || !match.nextMatchId || !match.nextSlot) return;

  const winner = winnerId(match);
  if (!winner) return;

  const next = await prisma.match.findUnique({ where: { id: match.nextMatchId } });
  if (!next) return;

  const current = match.nextSlot === "HOME" ? next.homeTeamId : next.awayTeamId;
  if (current === winner) return;

  const data: Prisma.MatchUncheckedUpdateInput =
    match.nextSlot === "HOME" ? { homeTeamId: winner } : { awayTeamId: winner };
  if (next.status === "SCHEDULED") {
    data.status = "TO_SCHEDULE";
    data.scheduledAt = null;
  }

  await prisma.$transaction([
    prisma.match.update({ where: { id: next.id }, data }),
    prisma.matchProposal.updateMany({
      where: { matchId: next.id, status: { in: ["OPEN", "CHOSEN"] } },
      data: { status: "CANCELLED" },
    }),
  ]);

  const homeId = match.nextSlot === "HOME" ? winner : next.homeTeamId;
  const awayId = match.nextSlot === "HOME" ? next.awayTeamId : winner;
  if (homeId && awayId) {
    await notifyTeams([homeId, awayId], {
      type: "OPPONENT_KNOWN",
      title: current ? "Adversaire modifié" : "Ton adversaire est connu",
      body: await matchLabel(next.id),
      href: `/matchs/${next.id}`,
    });
  }
}