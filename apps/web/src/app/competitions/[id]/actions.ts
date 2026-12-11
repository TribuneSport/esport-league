"use server";

import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { requireOrgAdmin } from "@/lib/org";

const TRANSITIONS: Record<string, string[]> = {
  DRAFT: ["REGISTRATION_OPEN"],
  REGISTRATION_OPEN: ["REGISTRATION_CLOSED"],
  REGISTRATION_CLOSED: ["REGISTRATION_OPEN"],
};

export async function setCompetitionStatus(formData: FormData) {
  const competitionId = String(formData.get("competitionId") ?? "");
  const next = String(formData.get("next") ?? "");

  const competition = await prisma.competition.findUnique({
    where: { id: competitionId },
  });
  if (!competition) redirect("/competitions");

  await requireOrgAdmin(competition.organizationId);

  if (!(TRANSITIONS[competition.status] ?? []).includes(next)) {
    redirect(
      `/competitions/${competitionId}?erreur=${encodeURIComponent("Ce changement de statut n’est pas possible.")}`,
    );
  }

  await prisma.competition.update({
    where: { id: competitionId },
    data: { status: next as "REGISTRATION_OPEN" | "REGISTRATION_CLOSED" },
  });

  redirect(`/competitions/${competitionId}`);
}