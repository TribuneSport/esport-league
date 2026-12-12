import { prisma } from "@esport/database";
import { computeStandings } from "@esport/competition-engine";

const DEFAULT_TIEBREAKERS = ["goal_difference", "goals_for", "head_to_head"];

export async function loadStandings(competition: {
  id: string;
  gameId: string;
  pointsWin: number;
  pointsDraw: number;
  pointsLoss: number;
}) {
  const rule = await prisma.gameRule.findUnique({
    where: {
      gameId_key: { gameId: competition.gameId, key: "ranking.tiebreakers" },
    },
  });
  const raw = rule?.value;
  const tiebreakers = Array.isArray(raw)
    ? raw.filter((x): x is string => typeof x === "string")
    : DEFAULT_TIEBREAKERS;

  const registrations = await prisma.competitionRegistration.findMany({
    where: { competitionId: competition.id, status: "ACCEPTED" },
    include: { team: { select: { id: true, name: true } } },
  });
  const teams = registrations
    .map((r) => r.team)
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const nameById = new Map(teams.map((t) => [t.id, t.name]));

  const validated = await prisma.match.findMany({
    where: { competitionId: competition.id, status: "VALIDATED" },
    include: { round: { select: { number: true } } },
    orderBy: [{ round: { number: "asc" } }, { position: "asc" }],
  });
  const results = validated.flatMap((m) =>
    m.homeTeamId !== null &&
    m.awayTeamId !== null &&
    m.homeScore !== null &&
    m.awayScore !== null
      ? [
          {
            homeTeamId: m.homeTeamId,
            awayTeamId: m.awayTeamId,
            homeScore: m.homeScore,
            awayScore: m.awayScore,
          },
        ]
      : [],
  );

  const rows = computeStandings(
    teams.map((t) => t.id),
    results,
    {
      pointsWin: competition.pointsWin,
      pointsDraw: competition.pointsDraw,
      pointsLoss: competition.pointsLoss,
      tiebreakers,
    },
  ).map((row) => ({ ...row, name: nameById.get(row.teamId) ?? "Équipe" }));

  const goals = await prisma.matchGoal.findMany({
    where: { match: { competitionId: competition.id }, playerId: { not: null } },
    include: {
      player: true,
      match: { select: { homeTeamId: true, awayTeamId: true } },
    },
  });
  const scorerMap = new Map<
    string,
    { playerId: string; name: string; teamId: string | null; goals: number }
  >();
  for (const g of goals) {
    if (!g.playerId || !g.player) continue;
    const teamId = g.side === "HOME" ? g.match.homeTeamId : g.match.awayTeamId;
    const key = `${g.playerId}|${teamId ?? ""}`;
    const entry = scorerMap.get(key) ?? {
      playerId: g.playerId,
      name: g.player.nickname,
      teamId,
      goals: 0,
    };
    entry.goals += 1;
    scorerMap.set(key, entry);
  }
  const scorers = [...scorerMap.values()]
    .sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name, "fr"))
    .map((s) => ({
      ...s,
      teamName: s.teamId ? (nameById.get(s.teamId) ?? "") : "",
    }));

  const totalMatches = await prisma.match.count({
    where: { competitionId: competition.id },
  });

  return {
    rows,
    scorers,
    tiebreakers,
    totalMatches,
    validatedMatches: validated.length,
  };
}