"use server";

import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";
import { requireOrgAdmin } from "@/lib/org";
import { effectiveTeamLimits } from "@/lib/limits";
import { notifyOrgAdmins, notifyTeams, teamName } from "@/lib/notifications";

function fail(competitionId: string, message: string): never {
  redirect(
    `/competitions/${competitionId}?erreur=${encodeURIComponent(message)}`,
  );
}

const OPEN_STATUSES: string[] = ["REGISTRATION_OPEN", "REGISTRATION_CLOSED"];

export async function requestRegistration(formData: FormData) {
  const competitionId = String(formData.get("competitionId") ?? "");
  const teamId = String(formData.get("teamId") ?? "");
  const message = String(formData.get("message") ?? "").trim().slice(0, 500);
  const user = await requireUser();

  const competition = await prisma.competition.findUnique({
    where: { id: competitionId },
    include: { gameMode: true },
  });
  if (!competition || competition.status === "DRAFT") redirect("/competitions");

  if (competition.status !== "REGISTRATION_OPEN") {
    fail(competitionId, "Les inscriptions ne sont pas ouvertes.");
  }
  if (competition.visibility !== "PUBLIC") {
    fail(
      competitionId,
      "Cette compétition est privée : l’inscription se fait sur invitation.",
    );
  }

  const team = await prisma.team.findFirst({
    where: {
      id: teamId,
      members: {
        some: { role: "CAPTAIN", leftAt: null, player: { userId: user.id } },
      },
    },
    include: { members: { where: { leftAt: null }, select: { role: true } } },
  });
  if (!team) {
    fail(competitionId, "Tu dois être capitaine de l’équipe pour l’inscrire.");
  }
  if (team.gameModeId !== competition.gameModeId) {
    fail(
      competitionId,
      "Le jeu ou le mode de l’équipe ne correspond pas à la compétition.",
    );
  }

  const limits = effectiveTeamLimits(competition.gameMode, competition);
  const total = team.members.length;
  const subs = team.members.filter((m) => m.role === "SUBSTITUTE").length;

  if (total < limits.minTotal) {
    fail(
      competitionId,
      `Ton équipe doit compter au moins ${limits.minTotal} joueur(s) : elle en compte ${total}.`,
    );
  }
  if (total > limits.maxTotal) {
    fail(
      competitionId,
      `Ton équipe dépasse l’effectif maximal de ${limits.maxTotal} joueurs (remplaçants inclus) : elle en compte ${total}.`,
    );
  }
  if (limits.maxSubstitutes !== null && subs > limits.maxSubstitutes) {
    fail(
      competitionId,
      `Ton équipe compte ${subs} remplaçant(s) : le maximum est ${limits.maxSubstitutes}.`,
    );
  }

  const existing = await prisma.competitionRegistration.findUnique({
    where: { competitionId_teamId: { competitionId, teamId } },
  });
  if (existing && existing.status !== "WITHDRAWN") {
    fail(competitionId, "Cette équipe a déjà une demande pour cette compétition.");
  }

  const accepted = await prisma.competitionRegistration.count({
    where: { competitionId, status: "ACCEPTED" },
  });
  const status = accepted >= competition.maxTeams ? "WAITLISTED" : "PENDING";

  if (existing) {
    await prisma.competitionRegistration.update({
      where: { id: existing.id },
      data: {
        status,
        message: message || null,
        requestedAt: new Date(),
        decidedAt: null,
        decidedById: null,
      },
    });
  } else {
    await prisma.competitionRegistration.create({
      data: { competitionId, teamId, status, message: message || null },
    });
  }

  await notifyOrgAdmins(competition.organizationId, {
    type: "REGISTRATION_REQUESTED",
    title:
      status === "WAITLISTED" ? "Équipe en liste d’attente" : "Nouvelle demande d’inscription",
    body: `${team.name} → ${competition.name}`,
    href: `/competitions/${competitionId}`,
    exceptUserId: user.id,
  });

  redirect(`/competitions/${competitionId}`);
}

export async function respondToRegistration(formData: FormData) {
  const registrationId = String(formData.get("registrationId") ?? "");
  const decision = String(formData.get("decision") ?? "");

  const registration = await prisma.competitionRegistration.findUnique({
    where: { id: registrationId },
    include: { competition: true },
  });
  if (!registration) redirect("/competitions");

  const competitionId = registration.competitionId;
  const user = await requireOrgAdmin(registration.competition.organizationId);

  if (!OPEN_STATUSES.includes(registration.competition.status)) {
    fail(competitionId, "Les inscriptions sont terminées pour cette compétition.");
  }

  if (decision === "ACCEPT") {
    if (registration.status !== "PENDING" && registration.status !== "WAITLISTED") {
      fail(competitionId, "Cette demande ne peut plus être acceptée.");
    }
    const accepted = await prisma.competitionRegistration.count({
      where: { competitionId, status: "ACCEPTED" },
    });
    if (accepted >= registration.competition.maxTeams) {
      fail(
        competitionId,
        "La compétition est complète : retire une équipe avant d’en accepter une autre.",
      );
    }
    await prisma.competitionRegistration.update({
      where: { id: registration.id },
      data: { status: "ACCEPTED", decidedAt: new Date(), decidedById: user.id },
    });
  } else if (decision === "REFUSE") {
    if (!["PENDING", "WAITLISTED", "ACCEPTED"].includes(registration.status)) {
      fail(competitionId, "Cette demande ne peut plus être refusée.");
    }
    await prisma.competitionRegistration.update({
      where: { id: registration.id },
      data: { status: "REFUSED", decidedAt: new Date(), decidedById: user.id },
    });
  } else {
    fail(competitionId, "Décision inconnue.");
  }

  await notifyTeams([registration.teamId], {
    type: decision === "ACCEPT" ? "REGISTRATION_ACCEPTED" : "REGISTRATION_REFUSED",
    title: decision === "ACCEPT" ? "Inscription acceptée" : "Inscription refusée",
    body: `${await teamName(registration.teamId)} · ${registration.competition.name}`,
    href: `/competitions/${competitionId}`,
    exceptUserId: user.id,
  });

  redirect(`/competitions/${competitionId}`);
}

export async function withdrawRegistration(formData: FormData) {
  const registrationId = String(formData.get("registrationId") ?? "");
  const user = await requireUser();

  const registration = await prisma.competitionRegistration.findUnique({
    where: { id: registrationId },
    include: { competition: true },
  });
  if (!registration) redirect("/competitions");

  const competitionId = registration.competitionId;

  const captain = await prisma.teamMember.findFirst({
    where: {
      teamId: registration.teamId,
      role: "CAPTAIN",
      leftAt: null,
      player: { userId: user.id },
    },
  });
  if (!captain) fail(competitionId, "Seul le capitaine peut retirer l’équipe.");

  if (!OPEN_STATUSES.includes(registration.competition.status)) {
    fail(competitionId, "La compétition est lancée : le retrait n’est plus possible.");
  }
  if (!["PENDING", "WAITLISTED", "ACCEPTED"].includes(registration.status)) {
    fail(competitionId, "Cette inscription ne peut pas être retirée.");
  }

  await prisma.competitionRegistration.update({
    where: { id: registration.id },
    data: { status: "WITHDRAWN", decidedAt: new Date() },
  });

  await notifyOrgAdmins(registration.competition.organizationId, {
    type: "REGISTRATION_WITHDRAWN",
    title: "Équipe retirée",
    body: `${await teamName(registration.teamId)} s’est retirée de ${registration.competition.name}`,
    href: `/competitions/${competitionId}`,
    exceptUserId: user.id,
  });

  redirect(`/competitions/${competitionId}`);
}