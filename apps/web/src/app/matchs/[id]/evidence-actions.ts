"use server";

import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";
import { isEvidenceType, parseEvidenceUrl } from "@/lib/evidence";

const MAX_PER_TEAM = 5;
const LOCKED_STATUSES: string[] = ["VALIDATED", "DISPUTED", "VERIFICATION_NEEDED"];

function fail(matchId: string, message: string): never {
  redirect(`/matchs/${matchId}?erreur=${encodeURIComponent(message)}#preuves`);
}

export async function addEvidence(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");
  const teamId = String(formData.get("teamId") ?? "");
  const typeRaw = String(formData.get("type") ?? "");
  const urlRaw = String(formData.get("url") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 200);
  const user = await requireUser();

  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { competition: true },
  });
  if (!match) redirect("/competitions");

  if (teamId !== match.homeTeamId && teamId !== match.awayTeamId) {
    fail(matchId, "Équipe invalide.");
  }

  const captain = await prisma.teamMember.findFirst({
    where: { teamId, role: "CAPTAIN", leftAt: null, player: { userId: user.id } },
  });
  if (!captain) {
    fail(matchId, "Seul le capitaine peut ajouter une preuve pour son équipe.");
  }

  if (match.competition.status !== "IN_PROGRESS") {
    fail(matchId, "La compétition n’est pas en cours.");
  }
  if (["TO_SCHEDULE", "CANCELLED"].includes(match.status)) {
    fail(matchId, "Ce match n’est pas encore disputé.");
  }
  if (
    match.status === "SCHEDULED" &&
    (!match.scheduledAt || match.scheduledAt.getTime() > Date.now())
  ) {
    fail(matchId, "Tu pourras ajouter des preuves après l’heure du match.");
  }

  if (!isEvidenceType(typeRaw)) fail(matchId, "Type de preuve invalide.");

  const parsed = parseEvidenceUrl(urlRaw, typeRaw);
  if (!parsed.ok) fail(matchId, parsed.error);

  const count = await prisma.matchEvidence.count({
    where: { matchId, teamId, removedAt: null },
  });
  if (count >= MAX_PER_TEAM) {
    fail(matchId, `Une équipe peut déposer ${MAX_PER_TEAM} pièces maximum par match.`);
  }

  await prisma.matchEvidence.create({
    data: {
      matchId,
      teamId,
      type: typeRaw,
      url: parsed.url,
      note: note || null,
      createdById: user.id,
    },
  });

  redirect(`/matchs/${matchId}#preuves`);
}

export async function removeEvidence(formData: FormData) {
  const evidenceId = String(formData.get("evidenceId") ?? "");
  const user = await requireUser();

  const evidence = await prisma.matchEvidence.findUnique({
    where: { id: evidenceId },
    include: { match: { include: { competition: true } } },
  });
  if (!evidence) redirect("/competitions");

  const match = evidence.match;
  if (evidence.removedAt) fail(match.id, "Cette pièce est déjà retirée.");

  const admin = await prisma.organizationMember.findFirst({
    where: {
      organizationId: match.competition.organizationId,
      userId: user.id,
      role: { in: ["OWNER", "COMPETITION_ADMIN"] },
    },
  });

  if (admin) {
    await prisma.$transaction([
      prisma.matchEvidence.update({
        where: { id: evidence.id },
        data: { removedAt: new Date(), removedById: user.id },
      }),
      prisma.matchDecision.create({
        data: {
          matchId: match.id,
          action: "EVIDENCE_REMOVED",
          decidedById: user.id,
          data: { evidenceId: evidence.id, teamId: evidence.teamId, url: evidence.url },
        },
      }),
    ]);
    redirect(`/matchs/${match.id}#preuves`);
  }

  const captain = await prisma.teamMember.findFirst({
    where: {
      teamId: evidence.teamId,
      role: "CAPTAIN",
      leftAt: null,
      player: { userId: user.id },
    },
  });
  if (!captain) fail(match.id, "Tu ne peux pas retirer cette pièce.");

  if (LOCKED_STATUSES.includes(match.status)) {
    fail(
      match.id,
      "Le match est en litige, en vérification ou validé : seul l’organisateur peut retirer une pièce.",
    );
  }

  await prisma.matchEvidence.update({
    where: { id: evidence.id },
    data: { removedAt: new Date(), removedById: user.id },
  });

  redirect(`/matchs/${match.id}#preuves`);
}