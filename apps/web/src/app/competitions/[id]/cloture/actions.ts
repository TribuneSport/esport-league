"use server";

import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { requireOrgAdmin } from "@/lib/org";

function fail(competitionId: string, message: string): never {
  redirect(`/competitions/${competitionId}?erreur=${encodeURIComponent(message)}`);
}

export async function finishCompetition(formData: FormData) {
  const competitionId = String(formData.get("competitionId") ?? "");
  const competition = await prisma.competition.findUnique({
    where: { id: competitionId },
  });
  if (!competition) redirect("/competitions");

  await requireOrgAdmin(competition.organizationId);

  if (competition.status !== "IN_PROGRESS") {
    fail(competitionId, "La compétition n’est pas en cours.");
  }

  const remaining = await prisma.match.count({
    where: {
      competitionId,
      status: { notIn: ["VALIDATED", "CANCELLED", "FORFEIT"] },
    },
  });
  if (remaining > 0) {
    fail(
      competitionId,
      `Il reste ${remaining} match(s) sans résultat validé : la compétition ne peut pas être clôturée.`,
    );
  }

  await prisma.competition.update({
    where: { id: competitionId },
    data: { status: "FINISHED" },
  });

  redirect(`/competitions/${competitionId}/classement`);
}

export async function reopenCompetition(formData: FormData) {
  const competitionId = String(formData.get("competitionId") ?? "");
  const competition = await prisma.competition.findUnique({
    where: { id: competitionId },
  });
  if (!competition) redirect("/competitions");

  await requireOrgAdmin(competition.organizationId);

  if (competition.status !== "FINISHED") {
    fail(competitionId, "La compétition n’est pas terminée.");
  }

  await prisma.competition.update({
    where: { id: competitionId },
    data: { status: "IN_PROGRESS" },
  });

  redirect(`/competitions/${competitionId}`);
}