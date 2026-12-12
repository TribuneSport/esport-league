"use server";

import { redirect } from "next/navigation";
import { prisma, Prisma } from "@esport/database";
import { requireOrgAdmin } from "@/lib/org";
import {
  FORMATS,
  parseDate,
  parseOptionalInt,
  parsePoints,
  type AllowedFormat,
} from "@/lib/form-parsers";

const STRUCTURE_STATUSES: string[] = [
  "DRAFT",
  "REGISTRATION_OPEN",
  "REGISTRATION_CLOSED",
];

function fail(id: string, message: string): never {
  redirect(`/competitions/${id}/modifier?erreur=${encodeURIComponent(message)}`);
}

export async function updateCompetition(formData: FormData) {
  const id = String(formData.get("competitionId") ?? "");

  const competition = await prisma.competition.findUnique({
    where: { id },
    include: { gameMode: true },
  });
  if (!competition) redirect("/competitions");

  await requireOrgAdmin(competition.organizationId);

  const canEditStructure = STRUCTURE_STATUSES.includes(competition.status);
  const canEditMode = competition.status === "DRAFT";

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim().slice(0, 1000);
  const rules = String(formData.get("rules") ?? "").trim().slice(0, 5000);
  const visibility =
    String(formData.get("visibility") ?? "") === "PRIVATE" ? "PRIVATE" : "PUBLIC";
  const startsAt = parseDate(String(formData.get("startsAt") ?? ""));
  const endsAt = parseDate(String(formData.get("endsAt") ?? ""));

  if (name.length < 3 || name.length > 80) {
    fail(id, "Le nom doit contenir entre 3 et 80 caractères.");
  }
  if (startsAt === undefined || endsAt === undefined) {
    fail(id, "Une des dates est invalide.");
  }
  if (startsAt && endsAt && endsAt < startsAt) {
    fail(id, "La date de fin doit être postérieure à la date de début.");
  }

  const data: Prisma.CompetitionUncheckedUpdateInput = {
    name,
    description: description || null,
    rules: rules || null,
    visibility,
    startsAt,
    endsAt,
  };

  let mode = competition.gameMode;
  if (canEditMode) {
    const gameModeId = String(formData.get("gameModeId") ?? "");
    if (gameModeId && gameModeId !== competition.gameModeId) {
      const newMode = await prisma.gameMode.findUnique({ where: { id: gameModeId } });
      if (!newMode) fail(id, "Mode de jeu introuvable.");
      mode = newMode;
      data.gameId = newMode.gameId;
      data.gameModeId = newMode.id;
    }
  }

  let maxPlayers = competition.maxPlayersPerTeam;
  let maxSubs = competition.maxSubstitutesPerTeam;

  if (canEditStructure) {
    const formatRaw = String(formData.get("format") ?? "");
    const maxTeams = Number(String(formData.get("maxTeams") ?? ""));
    const newMaxPlayers = parseOptionalInt(formData.get("maxPlayersPerTeam"), 1, 50);
    const newMaxSubs = parseOptionalInt(formData.get("maxSubstitutesPerTeam"), 0, 49);
    const pointsWin = parsePoints(formData.get("pointsWin"), 3);
    const pointsDraw = parsePoints(formData.get("pointsDraw"), 1);
    const pointsLoss = parsePoints(formData.get("pointsLoss"), 0);

    if (!FORMATS.includes(formatRaw as AllowedFormat)) {
      fail(id, "Choisis un format de compétition.");
    }
    if (!Number.isInteger(maxTeams) || maxTeams < 2 || maxTeams > 64) {
      fail(id, "Le nombre maximal d’équipes doit être compris entre 2 et 64.");
    }
    if (newMaxPlayers === undefined) {
      fail(id, "L’effectif maximal par équipe doit être un nombre entre 1 et 50.");
    }
    if (newMaxSubs === undefined) {
      fail(id, "Le nombre de remplaçants doit être un nombre entre 0 et 49.");
    }
    if (
      pointsWin === undefined ||
      pointsDraw === undefined ||
      pointsLoss === undefined
    ) {
      fail(id, "Le barème doit contenir des nombres entiers entre 0 et 20.");
    }

    maxPlayers = newMaxPlayers;
    maxSubs = newMaxSubs;
    data.format = formatRaw as AllowedFormat;
    data.maxTeams = maxTeams;
    data.maxPlayersPerTeam = newMaxPlayers;
    data.maxSubstitutesPerTeam = newMaxSubs;
    data.pointsWin = pointsWin;
    data.pointsDraw = pointsDraw;
    data.pointsLoss = pointsLoss;
  }

  const totalCap = maxPlayers ?? mode.maxTeamSize;
  if (maxSubs !== null && maxSubs >= totalCap) {
    fail(
      id,
      `Le nombre de remplaçants doit être inférieur à l’effectif maximal (${totalCap}) : il faut au moins un titulaire.`,
    );
  }

  const newMaxTeams =
    typeof data.maxTeams === "number" ? data.maxTeams : competition.maxTeams;
  const acceptedCount = await prisma.competitionRegistration.count({
    where: { competitionId: id, status: "ACCEPTED" },
  });
  if (newMaxTeams < acceptedCount) {
    fail(
      id,
      `${acceptedCount} équipe(s) sont déjà acceptées : le nombre maximal d’équipes ne peut pas être inférieur.`,
    );
  }

  const registered = await prisma.competitionRegistration.findMany({
    where: {
      competitionId: id,
      status: { in: ["PENDING", "ACCEPTED", "WAITLISTED"] },
    },
    include: {
      team: {
        include: { members: { where: { leftAt: null }, select: { role: true } } },
      },
    },
  });
  for (const r of registered) {
    const total = r.team.members.length;
    const subs = r.team.members.filter((m) => m.role === "SUBSTITUTE").length;
    if (total > totalCap) {
      fail(
        id,
        `L’équipe « ${r.team.name} » compte ${total} joueurs : l’effectif maximal ne peut pas descendre sous ce nombre.`,
      );
    }
    if (maxSubs !== null && subs > maxSubs) {
      fail(
        id,
        `L’équipe « ${r.team.name} » compte ${subs} remplaçant(s) : la limite ne peut pas descendre sous ce nombre.`,
      );
    }
  }

  await prisma.competition.update({ where: { id }, data });

  redirect(`/competitions/${id}`);
}