"use server";

import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { compareReports } from "@esport/competition-engine";
import { requireUser } from "@/lib/session";
import { requireOrgAdmin } from "@/lib/org";
import { getValidationRules, parseResultForm } from "@/lib/match-form";
import { advanceWinner, checkWinnerChange } from "@/lib/knockout";
import { matchLabel, notifyOrgAdmins, notifyTeams } from "@/lib/notifications";

function fail(matchId: string, message: string): never {
  redirect(`/matchs/${matchId}?erreur=${encodeURIComponent(message)}#resultat`);
}

const KNOCKOUT_TIE_MESSAGE =
  "Un match à élimination directe ne peut pas finir sur une égalité : saisis le score final, prolongation et tirs au but compris.";

const REPORTABLE: string[] = [
  "SCHEDULED",
  "AWAITING_RESULT",
  "DISPUTED",
  "VERIFICATION_NEEDED",
];

async function playerIds(teamId: string, includeFormer: boolean) {
  const members = await prisma.teamMember.findMany({
    where: { teamId, ...(includeFormer ? {} : { leftAt: null }) },
    select: { playerId: true },
  });
  return new Set(members.map((m) => m.playerId));
}

async function evaluateMatch(matchId: string) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { competition: true, reports: { include: { goals: true } } },
  });
  if (!match || !match.homeTeamId || !match.awayTeamId) return;

  const homeReport = match.reports.find((r) => r.teamId === match.homeTeamId);
  const awayReport = match.reports.find((r) => r.teamId === match.awayTeamId);

  if (!homeReport || !awayReport) {
    if (homeReport || awayReport) {
      await notifyTeams([homeReport ? match.awayTeamId : match.homeTeamId], {
        type: "RESULT_REPORTED",
        title: "Ton adversaire a déclaré le score",
        body: `${await matchLabel(matchId)} : déclare ton résultat pour validation.`,
        href: `/matchs/${matchId}#resultat`,
        captainsOnly: true,
      });
    }
    if (match.status === "SCHEDULED") {
      await prisma.match.update({
        where: { id: matchId },
        data: { status: "AWAITING_RESULT" },
      });
    }
    return;
  }

  const rules = await getValidationRules(match.competition.gameId);
  const toData = (r: typeof homeReport) => ({
    homeScore: r.homeScore,
    awayScore: r.awayScore,
    goals: r.goals.map((g) => ({
      side: g.side,
      playerId: g.playerId,
      minute: g.minute,
    })),
  });

  const outcome = compareReports(toData(homeReport), toData(awayReport), rules);

  if (outcome === "MATCH") {
    await prisma.$transaction([
      prisma.match.update({
        where: { id: matchId },
        data: {
          status: "VALIDATED",
          homeScore: homeReport.homeScore,
          awayScore: homeReport.awayScore,
          resultValidatedAt: new Date(),
          resultSource: "AUTO",
        },
      }),
      prisma.matchGoal.deleteMany({ where: { matchId } }),
      prisma.matchGoal.createMany({
        data: homeReport.goals.map((g) => ({
          matchId,
          side: g.side,
          playerId: g.playerId,
          minute: g.minute,
        })),
      }),
      prisma.matchDecision.create({
        data: { matchId, action: "AUTO_VALIDATED" },
      }),
    ]);
    await advanceWinner(matchId);
    await notifyTeams([match.homeTeamId, match.awayTeamId], {
      type: "RESULT_VALIDATED",
      title: "Résultat validé",
      body: await matchLabel(matchId, true),
      href: `/matchs/${matchId}`,
    });
    return;
  }

  const next = outcome === "SCORE_MISMATCH" ? "DISPUTED" : "VERIFICATION_NEEDED";
  if (match.status !== next) {
    await prisma.$transaction([
      prisma.match.update({ where: { id: matchId }, data: { status: next } }),
      prisma.matchDecision.create({
        data: {
          matchId,
          action: next === "DISPUTED" ? "DISPUTE_DETECTED" : "VERIFICATION_REQUESTED",
        },
      }),
    ]);

    const content = {
      type: next === "DISPUTED" ? "RESULT_DISPUTED" : "RESULT_VERIFICATION",
      title: next === "DISPUTED" ? "Scores différents : litige" : "Vérification nécessaire",
      body: `${await matchLabel(matchId)} : à examiner par l’organisateur.`,
      href: `/matchs/${matchId}#resultat`,
    };
    await notifyTeams([match.homeTeamId, match.awayTeamId], {
      ...content,
      captainsOnly: true,
    });
    await notifyOrgAdmins(match.competition.organizationId, content);
  }
}

export async function submitReport(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");
  const teamId = String(formData.get("teamId") ?? "");
  const user = await requireUser();

  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { competition: true },
  });
  if (!match) redirect("/competitions");

  if (!match.homeTeamId || !match.awayTeamId) {
    fail(matchId, "Les équipes de ce match ne sont pas encore définies.");
  }
  if (teamId !== match.homeTeamId && teamId !== match.awayTeamId) {
    fail(matchId, "Équipe invalide.");
  }

  const captain = await prisma.teamMember.findFirst({
    where: { teamId, role: "CAPTAIN", leftAt: null, player: { userId: user.id } },
  });
  if (!captain) {
    fail(matchId, "Seul le capitaine peut déclarer le résultat de son équipe.");
  }

  if (match.competition.status !== "IN_PROGRESS") {
    fail(matchId, "La compétition n’est pas en cours.");
  }
  if (!REPORTABLE.includes(match.status)) {
    fail(
      matchId,
      match.status === "VALIDATED"
        ? "Le résultat est déjà validé."
        : "Ce match ne peut pas recevoir de déclaration.",
    );
  }
  if (
    match.status === "SCHEDULED" &&
    (!match.scheduledAt || match.scheduledAt.getTime() > Date.now())
  ) {
    fail(
      matchId,
      "Le match n’a pas encore eu lieu : tu pourras déclarer le résultat après l’heure prévue.",
    );
  }

  const rules = await getValidationRules(match.competition.gameId);
  const [homePlayers, awayPlayers] = await Promise.all([
    playerIds(match.homeTeamId, false),
    playerIds(match.awayTeamId, false),
  ]);
  const parsed = parseResultForm(formData, rules, homePlayers, awayPlayers);
  if (!parsed.ok) fail(matchId, parsed.error);

  if (
    match.competition.format === "KNOCKOUT" &&
    parsed.homeScore === parsed.awayScore
  ) {
    fail(matchId, KNOCKOUT_TIE_MESSAGE);
  }

  const goalsData = parsed.goals.map((g) => ({
    side: g.side,
    playerId: g.playerId,
    minute: g.minute,
  }));

  await prisma.matchReport.upsert({
    where: { matchId_teamId: { matchId, teamId } },
    update: {
      homeScore: parsed.homeScore,
      awayScore: parsed.awayScore,
      submittedById: user.id,
      goals: { deleteMany: {}, create: goalsData },
    },
    create: {
      matchId,
      teamId,
      homeScore: parsed.homeScore,
      awayScore: parsed.awayScore,
      submittedById: user.id,
      goals: { create: goalsData },
    },
  });

  await evaluateMatch(matchId);

  redirect(`/matchs/${matchId}#resultat`);
}

export async function resolveMatch(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");

  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { competition: true },
  });
  if (!match) redirect("/competitions");

  const user = await requireOrgAdmin(match.competition.organizationId);

  if (match.competition.status !== "IN_PROGRESS") {
    fail(matchId, "La compétition n’est pas en cours.");
  }
  if (!match.homeTeamId || !match.awayTeamId) {
    fail(matchId, "Les équipes de ce match ne sont pas encore définies.");
  }
  if (["CANCELLED", "FORFEIT", "TO_SCHEDULE"].includes(match.status)) {
    fail(matchId, "Ce match ne peut pas recevoir de résultat dans son état actuel.");
  }

  const justification = String(formData.get("justification") ?? "").trim();
  if (justification.length < 10 || justification.length > 1000) {
    fail(matchId, "La justification est obligatoire (10 caractères minimum).");
  }

  const rules = await getValidationRules(match.competition.gameId);
  const [homePlayers, awayPlayers] = await Promise.all([
    playerIds(match.homeTeamId, true),
    playerIds(match.awayTeamId, true),
  ]);
  const parsed = parseResultForm(formData, rules, homePlayers, awayPlayers);
  if (!parsed.ok) fail(matchId, parsed.error);

  if (match.competition.format === "KNOCKOUT") {
    if (parsed.homeScore === parsed.awayScore) {
      fail(matchId, KNOCKOUT_TIE_MESSAGE);
    }
    const blocked = await checkWinnerChange(matchId, parsed.homeScore, parsed.awayScore);
    if (blocked) fail(matchId, blocked);
  }

  await prisma.$transaction([
    prisma.match.update({
      where: { id: matchId },
      data: {
        status: "VALIDATED",
        homeScore: parsed.homeScore,
        awayScore: parsed.awayScore,
        resultValidatedAt: new Date(),
        resultSource: "ADMIN",
      },
    }),
    prisma.matchGoal.deleteMany({ where: { matchId } }),
    prisma.matchGoal.createMany({
      data: parsed.goals.map((g) => ({
        matchId,
        side: g.side,
        playerId: g.playerId,
        minute: g.minute,
      })),
    }),
    prisma.matchDecision.create({
      data: {
        matchId,
        action: "ADMIN_RESOLVED",
        justification,
        decidedById: user.id,
        data: {
          homeScore: parsed.homeScore,
          awayScore: parsed.awayScore,
          previousStatus: match.status,
        },
      },
    }),
  ]);

  await advanceWinner(matchId);

  await notifyTeams([match.homeTeamId, match.awayTeamId], {
    type: "RESULT_VALIDATED",
    title: "Résultat fixé par l’organisateur",
    body: await matchLabel(matchId, true),
    href: `/matchs/${matchId}`,
    exceptUserId: user.id,
  });

  redirect(`/matchs/${matchId}#resultat`);
}