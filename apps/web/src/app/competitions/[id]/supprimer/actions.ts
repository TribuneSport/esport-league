"use server";

import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { getOrgOwner } from "@/lib/org";

const DELETABLE: string[] = ["DRAFT", "REGISTRATION_OPEN", "REGISTRATION_CLOSED"];

export async function deleteCompetition(formData: FormData) {
  const id = String(formData.get("competitionId") ?? "");

  const competition = await prisma.competition.findUnique({ where: { id } });
  if (!competition) redirect("/competitions");

  const owner = await getOrgOwner(competition.organizationId);
  if (!owner) {
    redirect(
      `/competitions/${id}?erreur=${encodeURIComponent("Seul l’organisateur peut supprimer une compétition.")}`,
    );
  }

  if (!DELETABLE.includes(competition.status)) {
    redirect(
      `/competitions/${id}?erreur=${encodeURIComponent("Une compétition lancée ne peut plus être supprimée.")}`,
    );
  }

  await prisma.competition.delete({ where: { id } });

  redirect(`/organisations/${competition.organizationId}`);
}