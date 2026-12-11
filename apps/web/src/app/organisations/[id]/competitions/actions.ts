"use server";

import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { requireOrgAdmin } from "@/lib/org";

const FORMATS = ["LEAGUE", "LEAGUE_HOME_AWAY", "KNOCKOUT"] as const;
type AllowedFormat = (typeof FORMATS)[number];

function fail(organizationId: string, message: string): never {
  redirect(
    `/organisations/${organizationId}/competitions/nouvelle?erreur=${encodeURIComponent(message)}`,
  );
}

function parseDate(value: string): Date | null | undefined {
  if (!value) return null;
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function parsePoints(value: FormDataEntryValue | null, fallback: number) {
  const raw = String(value ?? "").trim();
  if (raw === "") return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 20 ? n : undefined;
}

function parseOptionalInt(
  value: FormDataEntryValue | null,
  min: number,
  max: number,
): number | null | undefined {
  const raw = String(value ?? "").trim();
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
}

export async function createCompetition(formData: FormData) {
  const organizationId = String(formData.get("organizationId") ?? "");
  const user = await requireOrgAdmin(organizationId);

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim().slice(0, 1000);
  const rules = String(formData.get("rules") ?? "").trim().slice(0, 5000);
  const gameModeId = String(formData.get("gameModeId") ?? "");
  const formatRaw = String(formData.get("format") ?? "");
  const visibility =
    String(formData.get("visibility") ?? "") === "PRIVATE" ? "PRIVATE" : "PUBLIC";
  const maxTeams = Number(String(formData.get("maxTeams") ?? ""));
  const maxPlayersPerTeam = parseOptionalInt(formData.get("maxPlayersPerTeam"), 1, 50);
  const maxSubstitutesPerTeam = parseOptionalInt(
    formData.get("maxSubstitutesPerTeam"),
    0,
    49,
  );
  const startsAt = parseDate(String(formData.get("startsAt") ?? ""));
  const endsAt = parseDate(String(formData.get("endsAt") ?? ""));
  const pointsWin = parsePoints(formData.get("pointsWin"), 3);
  const pointsDraw = parsePoints(formData.get("pointsDraw"), 1);
  const pointsLoss = parsePoints(formData.get("pointsLoss"), 0);

  if (name.length < 3 || name.length > 80) {
    fail(organizationId, "Le nom doit contenir entre 3 et 80 caractères.");
  }
  if (!FORMATS.includes(formatRaw as AllowedFormat)) {
    fail(organizationId, "Choisis un format de compétition.");
  }
  if (!Number.isInteger(maxTeams) || maxTeams < 2 || maxTeams > 64) {
    fail(organizationId, "Le nombre maximal d’équipes doit être compris entre 2 et 64.");
  }
  if (maxPlayersPerTeam === undefined) {
    fail(organizationId, "L’effectif maximal par équipe doit être un nombre entre 1 et 50.");
  }
  if (maxSubstitutesPerTeam === undefined) {
    fail(organizationId, "Le nombre de remplaçants doit être un nombre entre 0 et 49.");
  }
  if (startsAt === undefined || endsAt === undefined) {
    fail(organizationId, "Une des dates est invalide.");
  }
  if (startsAt && endsAt && endsAt < startsAt) {
    fail(organizationId, "La date de fin doit être postérieure à la date de début.");
  }
  if (
    pointsWin === undefined ||
    pointsDraw === undefined ||
    pointsLoss === undefined
  ) {
    fail(organizationId, "Le barème doit contenir des nombres entiers entre 0 et 20.");
  }

  const mode = await prisma.gameMode.findUnique({ where: { id: gameModeId } });
  if (!mode) fail(organizationId, "Choisis un jeu et un mode.");

  const totalCap = maxPlayersPerTeam ?? mode.maxTeamSize;
  if (maxSubstitutesPerTeam !== null && maxSubstitutesPerTeam >= totalCap) {
    fail(
      organizationId,
      `Le nombre de remplaçants doit être inférieur à l’effectif maximal (${totalCap}) : il faut au moins un titulaire.`,
    );
  }

  const competition = await prisma.competition.create({
    data: {
      organizationId,
      gameId: mode.gameId,
      gameModeId: mode.id,
      name,
      description: description || null,
      rules: rules || null,
      format: formatRaw as AllowedFormat,
      visibility,
      maxTeams,
      maxPlayersPerTeam,
      maxSubstitutesPerTeam,
      startsAt: startsAt ?? null,
      endsAt: endsAt ?? null,
      pointsWin,
      pointsDraw,
      pointsLoss,
      createdById: user.id,
    },
  });

  redirect(`/competitions/${competition.id}`);
}