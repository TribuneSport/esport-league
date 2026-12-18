"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import {
  drawRandomOrder,
  generateKnockoutBracket,
  generateRoundRobin,
  knockoutRoundName,
} from "@esport/competition-engine";
import { requireOrgAdmin } from "@/lib/org";
import { notifyTeams } from "@/lib/notifications";

const SUPPORTED_FORMATS: string[] = ["LEAGUE", "LEAGUE_HOME_AWAY", "KNOCKOUT"];

function fail(competitionId: string, message: string): never {
  redirect(
    `/competitions/${competitionId}?erreur=${encodeURIComponent(message)}#tirage`,
  );
}

export async function proposeDraw(formData: FormData) {
  const competitionId = String(formData.get("competitionId") ?? "");

  const competition = await prisma.competition.findUnique({
    where: { id: competitionId },
  });
  if (!competition) redirect("/competitions");

  const user = await requireOrgAdmin(competition.organizationId);

  if (competition.status !== "REGISTRATION_CLOSED") {
    fail(competitionId, "Ferme les inscriptions avant de lancer le tirage.");
  }
  if (!SUPPORTED_FORMATS.includes(competition.format)) {
    fail(competitionId, "Le tirage de ce format arrive prochainement.");
  }

  const pendingCount = await prisma.competitionRegistration.count({
    where: { competitionId, status: "PENDING" },
  });
  if (pendingCount > 0) {
    fail(
      competitionId,
      `${pendingCount} demande(s) d’inscription sont encore en attente : accepte-les ou refuse-les avant le tirage.`,
    );
  }

  const accepted = await prisma.competitionRegistration.findMany({
    where: { competitionId, status: "ACCEPTED" },
    select: { teamId: true },
  });
  if (accepted.length < 2) {
    fail(competitionId, "Il faut au moins 2 équipes acceptées pour lancer le tirage.");
  }

  const seed = randomUUID().slice(0, 8);
  const order = drawRandomOrder(
    accepted.map((r) => r.teamId),
    seed,
  );

  await prisma.$transaction([
    prisma.draw.updateMany({
      where: { competitionId, status: "PROPOSED" },
      data: { status: "DISCARDED" },
    }),
    prisma.draw.create({
      data: {
        competitionId,
        method: "RANDOM",
        seed,
        order,
        createdById: user.id,
      },
    }),
  ]);

  redirect(`/competitions/${competitionId}#tirage`);
}

export async function validateDraw(formData: FormData) {
  const drawId = String(formData.get("drawId") ?? "");

  const draw = await prisma.draw.findUnique({
    where: { id: drawId },
    include: { competition: true },
  });
  if (!draw) redirect("/competitions");

  const competition = draw.competition;
  const competitionId = competition.id;
  await requireOrgAdmin(competition.organizationId);

  if (draw.status !== "PROPOSED") {
    fail(competitionId, "Ce tirage n’est plus en attente de validation.");
  }
  if (competition.status !== "REGISTRATION_CLOSED") {
    fail(competitionId, "Les inscriptions doivent être fermées pour valider le tirage.");
  }
  if (!SUPPORTED_FORMATS.includes(competition.format)) {
    fail(competitionId, "Le tirage de ce format arrive prochainement.");
  }

  const rawOrder = draw.order;
  const order = Array.isArray(rawOrder)
    ? rawOrder.filter((x): x is string => typeof x === "string")
    : [];

  const pendingCount = await prisma.competitionRegistration.count({
    where: { competitionId, status: "PENDING" },
  });
  if (pendingCount > 0) {
    fail(
      competitionId,
      `${pendingCount} demande(s) d’inscription sont encore en attente : traite-les puis relance le tirage.`,
    );
  }

  const accepted = await prisma.competitionRegistration.findMany({
    where: { competitionId, status: "ACCEPTED" },
    select: { teamId: true },
  });
  const acceptedIds = new Set(accepted.map((r) => r.teamId));
  const sameTeams =
    order.length === acceptedIds.size && order.every((id) => acceptedIds.has(id));
  if (!sameTeams) {
    fail(
      competitionId,
      "Les équipes acceptées ont changé depuis ce tirage : relance un nouveau tirage.",
    );
  }

  if (competition.format === "KNOCKOUT") {
    const bracket = generateKnockoutBracket(order);
    const totalRounds = Math.max(...bracket.map((b) => b.round));

    const roundIds = new Map<number, string>();
    for (let r = 1; r <= totalRounds; r++) roundIds.set(r, randomUUID());

    const keyOf = (round: number, position: number) => `${round}:${position}`;
    const matchIds = new Map<string, string>();
    for (const b of bracket) {
      if (!b.bye) matchIds.set(keyOf(b.round, b.position), randomUUID());
    }
    const byes = bracket.filter((b) => b.bye);

    const matchData = bracket
      .filter((b) => !b.bye)
      .map((b) => {
        let homeTeamId = b.home;
        let awayTeamId = b.away;
        for (const bye of byes) {
          if (bye.nextRound === b.round && bye.nextPosition === b.position) {
            const team = bye.home ?? bye.away;
            if (bye.nextSlot === "HOME") homeTeamId = team;
            else awayTeamId = team;
          }
        }
        const nextMatchId =
          b.nextRound !== null && b.nextPosition !== null
            ? (matchIds.get(keyOf(b.nextRound, b.nextPosition)) ?? null)
            : null;
        return {
          id: matchIds.get(keyOf(b.round, b.position)) as string,
          competitionId,
          roundId: roundIds.get(b.round) as string,
          homeTeamId,
          awayTeamId,
          position: b.position,
          nextMatchId,
          nextSlot: b.nextSlot,
        };
      });

    await prisma.$transaction([
      prisma.round.createMany({
        data: Array.from({ length: totalRounds }, (_, i) => ({
          id: roundIds.get(i + 1) as string,
          competitionId,
          number: i + 1,
          name: knockoutRoundName(i + 1, totalRounds),
        })),
      }),
      prisma.match.createMany({ data: matchData }),
      prisma.draw.update({
        where: { id: draw.id },
        data: { status: "VALIDATED", validatedAt: new Date() },
      }),
      prisma.draw.updateMany({
        where: { competitionId, status: "PROPOSED", id: { not: draw.id } },
        data: { status: "DISCARDED" },
      }),
      prisma.competition.update({
        where: { id: competitionId },
        data: { status: "IN_PROGRESS" },
      }),
    ]);

    await notifyTeams(order, {
      type: "DRAW_DONE",
      title: "Tirage au sort effectué",
      body: `${competition.name} : le tableau est disponible.`,
      href: `/competitions/${competitionId}/tableau`,
    });
    redirect(`/competitions/${competitionId}/tableau`);
  }

  const fixtures = generateRoundRobin(order, competition.format === "LEAGUE_HOME_AWAY");
  const roundIds = fixtures.map(() => randomUUID());

  await prisma.$transaction([
    prisma.round.createMany({
      data: fixtures.map((_, i) => ({
        id: roundIds[i],
        competitionId,
        number: i + 1,
        name: `Journée ${i + 1}`,
      })),
    }),
    prisma.match.createMany({
      data: fixtures.flatMap((matches, i) =>
        matches.map((m, j) => ({
          competitionId,
          roundId: roundIds[i],
          homeTeamId: m.home,
          awayTeamId: m.away,
          position: j,
        })),
      ),
    }),
    prisma.draw.update({
      where: { id: draw.id },
      data: { status: "VALIDATED", validatedAt: new Date() },
    }),
    prisma.draw.updateMany({
      where: { competitionId, status: "PROPOSED", id: { not: draw.id } },
      data: { status: "DISCARDED" },
    }),
    prisma.competition.update({
      where: { id: competitionId },
      data: { status: "IN_PROGRESS" },
    }),
  ]);

  await notifyTeams(order, {
    type: "DRAW_DONE",
    title: "Tirage au sort effectué",
    body: `${competition.name} : le calendrier est disponible.`,
    href: `/competitions/${competitionId}/calendrier`,
  });
  redirect(`/competitions/${competitionId}/calendrier`);
}