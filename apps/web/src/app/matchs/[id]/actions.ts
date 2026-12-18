"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";
import { requireOrgAdmin } from "@/lib/org";
import { parseParisLocal } from "@/lib/datetime";
import { formatParis, matchLabel, notifyTeams } from "@/lib/notifications";

function fail(matchId: string, message: string): never {
  redirect(`/matchs/${matchId}?erreur=${encodeURIComponent(message)}`);
}

type MatchForCheck = {
  id: string;
  status: string;
  competition: { status: string };
};

function ensureSchedulable(match: MatchForCheck): void {
  if (match.competition.status !== "IN_PROGRESS") {
    fail(match.id, "La compétition n’est pas en cours.");
  }
  if (match.status !== "TO_SCHEDULE") {
    fail(match.id, "Ce match est déjà programmé.");
  }
}

async function isCaptainOf(userId: string, teamId: string) {
  const member = await prisma.teamMember.findFirst({
    where: { teamId, role: "CAPTAIN", leftAt: null, player: { userId } },
    select: { id: true },
  });
  return Boolean(member);
}

async function loadMatch(matchId: string) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { competition: true },
  });
  if (!match) redirect("/competitions");
  return match;
}

async function loadProposal(proposalId: string) {
  const proposal = await prisma.matchProposal.findUnique({
    where: { id: proposalId },
    include: { match: { include: { competition: true } } },
  });
  if (!proposal) redirect("/competitions");
  return proposal;
}

export async function proposeSlots(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");
  const user = await requireUser();
  const match = await loadMatch(matchId);
  ensureSchedulable(match);

  let proposerTeamId: string | null = null;
  if (match.homeTeamId && (await isCaptainOf(user.id, match.homeTeamId))) {
    proposerTeamId = match.homeTeamId;
  } else if (match.awayTeamId && (await isCaptainOf(user.id, match.awayTeamId))) {
    proposerTeamId = match.awayTeamId;
  }
  if (!proposerTeamId) {
    fail(matchId, "Seul le capitaine d’une des deux équipes peut proposer des créneaux.");
  }

  const active = await prisma.matchProposal.count({
    where: { matchId, status: { in: ["OPEN", "CHOSEN"] } },
  });
  if (active > 0) {
    fail(matchId, "Des propositions sont déjà en cours pour ce match.");
  }

  const slots: Date[] = [];
  for (let i = 1; i <= 5; i++) {
    const raw = String(formData.get(`slot${i}`) ?? "").trim();
    if (!raw) continue;
    const date = parseParisLocal(raw);
    if (!date) fail(matchId, `Le créneau ${i} est invalide.`);
    slots.push(date);
  }

  if (slots.length === 0) fail(matchId, "Propose au moins un créneau.");
  if (new Set(slots.map((d) => d.getTime())).size !== slots.length) {
    fail(matchId, "Deux créneaux sont identiques.");
  }
  const now = Date.now();
  if (slots.some((d) => d.getTime() <= now)) {
    fail(matchId, "Les créneaux doivent être dans le futur.");
  }

  const batchId = randomUUID();
  await prisma.matchProposal.createMany({
    data: slots.map((startsAt) => ({
      matchId,
      proposedByTeamId: proposerTeamId,
      startsAt,
      batchId,
      createdById: user.id,
    })),
  });

  const otherTeamId =
    proposerTeamId === match.homeTeamId ? match.awayTeamId : match.homeTeamId;
  if (otherTeamId) {
    await notifyTeams([otherTeamId], {
      type: "SLOTS_PROPOSED",
      title: "Créneaux proposés",
      body: `${await matchLabel(matchId)} : choisis un créneau.`,
      href: `/matchs/${matchId}`,
      captainsOnly: true,
      exceptUserId: user.id,
    });
  }

  redirect(`/matchs/${matchId}`);
}

export async function chooseSlot(formData: FormData) {
  const proposalId = String(formData.get("proposalId") ?? "");
  const user = await requireUser();
  const proposal = await loadProposal(proposalId);
  const match = proposal.match;
  ensureSchedulable(match);

  if (proposal.status !== "OPEN") {
    fail(match.id, "Ce créneau n’est plus disponible.");
  }
  if (proposal.startsAt.getTime() <= Date.now()) {
    fail(match.id, "Ce créneau est déjà passé.");
  }

  const responderTeamId =
    proposal.proposedByTeamId === match.homeTeamId
      ? match.awayTeamId
      : match.homeTeamId;
  if (!responderTeamId || !(await isCaptainOf(user.id, responderTeamId))) {
    fail(match.id, "Seul le capitaine de l’équipe adverse peut choisir un créneau.");
  }

  await prisma.$transaction([
    prisma.matchProposal.update({
      where: { id: proposal.id },
      data: { status: "CHOSEN" },
    }),
    prisma.matchProposal.updateMany({
      where: { matchId: match.id, status: "OPEN", id: { not: proposal.id } },
      data: { status: "REJECTED" },
    }),
  ]);

  await notifyTeams([proposal.proposedByTeamId], {
    type: "SLOT_CHOSEN",
    title: "Créneau choisi : à confirmer",
    body: `${await matchLabel(match.id)} · ${formatParis(proposal.startsAt)}`,
    href: `/matchs/${match.id}`,
    captainsOnly: true,
    exceptUserId: user.id,
  });

  redirect(`/matchs/${match.id}`);
}

export async function rejectAllSlots(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");
  const user = await requireUser();
  const match = await loadMatch(matchId);
  ensureSchedulable(match);

  const open = await prisma.matchProposal.findMany({
    where: { matchId, status: "OPEN" },
  });
  if (open.length === 0) fail(matchId, "Aucune proposition à refuser.");

  const proposerTeamId = open[0].proposedByTeamId;
  const responderTeamId =
    proposerTeamId === match.homeTeamId ? match.awayTeamId : match.homeTeamId;
  if (!responderTeamId || !(await isCaptainOf(user.id, responderTeamId))) {
    fail(matchId, "Seul le capitaine de l’équipe adverse peut refuser les créneaux.");
  }

  await prisma.matchProposal.updateMany({
    where: { matchId, status: "OPEN" },
    data: { status: "REJECTED" },
  });

  await notifyTeams([proposerTeamId], {
    type: "SLOTS_REJECTED",
    title: "Créneaux refusés",
    body: `${await matchLabel(matchId)} : propose d’autres créneaux.`,
    href: `/matchs/${matchId}`,
    captainsOnly: true,
    exceptUserId: user.id,
  });

  redirect(`/matchs/${matchId}`);
}

export async function cancelProposals(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");
  const user = await requireUser();
  const match = await loadMatch(matchId);
  ensureSchedulable(match);

  const active = await prisma.matchProposal.findMany({
    where: { matchId, status: { in: ["OPEN", "CHOSEN"] } },
  });
  if (active.length === 0) fail(matchId, "Aucune proposition en cours.");

  if (!(await isCaptainOf(user.id, active[0].proposedByTeamId))) {
    fail(matchId, "Seul le capitaine qui a proposé les créneaux peut les annuler.");
  }

  await prisma.matchProposal.updateMany({
    where: { matchId, status: { in: ["OPEN", "CHOSEN"] } },
    data: { status: "CANCELLED" },
  });

  redirect(`/matchs/${matchId}`);
}

export async function confirmSlot(formData: FormData) {
  const proposalId = String(formData.get("proposalId") ?? "");
  const user = await requireUser();
  const proposal = await loadProposal(proposalId);
  const match = proposal.match;
  ensureSchedulable(match);

  if (proposal.status !== "CHOSEN") {
    fail(match.id, "Ce créneau n’est pas en attente de confirmation.");
  }
  if (!(await isCaptainOf(user.id, proposal.proposedByTeamId))) {
    fail(match.id, "Seul le capitaine qui a proposé le créneau peut le confirmer.");
  }
  if (proposal.startsAt.getTime() <= Date.now()) {
    fail(match.id, "Ce créneau est déjà passé : refuse-le et propose-en un autre.");
  }

  await prisma.$transaction([
    prisma.matchProposal.update({
      where: { id: proposal.id },
      data: { status: "CONFIRMED" },
    }),
    prisma.match.update({
      where: { id: match.id },
      data: { scheduledAt: proposal.startsAt, status: "SCHEDULED", reminderSentAt: null },
    }),
  ]);

  await notifyTeams(
    [match.homeTeamId, match.awayTeamId].filter((id): id is string => Boolean(id)),
    {
      type: "MATCH_SCHEDULED",
      title: "Match programmé",
      body: `${await matchLabel(match.id)} · ${formatParis(proposal.startsAt)}`,
      href: `/matchs/${match.id}`,
      exceptUserId: user.id,
    },
  );

  redirect(`/matchs/${match.id}`);
}

export async function declineChoice(formData: FormData) {
  const proposalId = String(formData.get("proposalId") ?? "");
  const user = await requireUser();
  const proposal = await loadProposal(proposalId);
  const match = proposal.match;
  ensureSchedulable(match);

  if (proposal.status !== "CHOSEN") {
    fail(match.id, "Ce créneau n’est pas en attente de confirmation.");
  }
  if (!(await isCaptainOf(user.id, proposal.proposedByTeamId))) {
    fail(match.id, "Seul le capitaine qui a proposé le créneau peut le refuser.");
  }

  await prisma.matchProposal.update({
    where: { id: proposal.id },
    data: { status: "REJECTED" },
  });

  const responderId =
    proposal.proposedByTeamId === match.homeTeamId ? match.awayTeamId : match.homeTeamId;
  if (responderId) {
    await notifyTeams([responderId], {
      type: "SLOT_DECLINED",
      title: "Créneau refusé par l’équipe adverse",
      body: `${await matchLabel(match.id)} : un nouveau créneau est à trouver.`,
      href: `/matchs/${match.id}`,
      captainsOnly: true,
      exceptUserId: user.id,
    });
  }

  redirect(`/matchs/${match.id}`);
}

export async function setDateByOrganizer(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");
  const match = await loadMatch(matchId);
  await requireOrgAdmin(match.competition.organizationId);

  if (match.competition.status !== "IN_PROGRESS") {
    fail(matchId, "La compétition n’est pas en cours.");
  }
  if (match.status !== "TO_SCHEDULE" && match.status !== "SCHEDULED") {
    fail(matchId, "La date de ce match ne peut plus être modifiée.");
  }

  const date = parseParisLocal(String(formData.get("date") ?? "").trim());
  if (!date) fail(matchId, "Date invalide.");

  await prisma.$transaction([
    prisma.matchProposal.updateMany({
      where: { matchId, status: { in: ["OPEN", "CHOSEN"] } },
      data: { status: "CANCELLED" },
    }),
    prisma.match.update({
      where: { id: matchId },
      data: { scheduledAt: date, status: "SCHEDULED", reminderSentAt: null },
    }),
  ]);

  await notifyTeams(
    [match.homeTeamId, match.awayTeamId].filter((id): id is string => Boolean(id)),
    {
      type: "MATCH_SCHEDULED",
      title: "Date fixée par l’organisateur",
      body: `${await matchLabel(matchId)} · ${formatParis(date)}`,
      href: `/matchs/${matchId}`,
    },
  );

  redirect(`/matchs/${matchId}`);
}

export async function clearDateByOrganizer(formData: FormData) {
  const matchId = String(formData.get("matchId") ?? "");
  const match = await loadMatch(matchId);
  await requireOrgAdmin(match.competition.organizationId);

  if (match.competition.status !== "IN_PROGRESS") {
    fail(matchId, "La compétition n’est pas en cours.");
  }
  if (match.status !== "SCHEDULED") {
    fail(matchId, "Ce match n’est pas programmé.");
  }

  await prisma.$transaction([
    prisma.matchProposal.updateMany({
      where: { matchId, status: { in: ["OPEN", "CHOSEN"] } },
      data: { status: "CANCELLED" },
    }),
    prisma.match.update({
      where: { id: matchId },
      data: { scheduledAt: null, status: "TO_SCHEDULE" },
    }),
  ]);

  await notifyTeams(
    [match.homeTeamId, match.awayTeamId].filter((id): id is string => Boolean(id)),
    {
      type: "MATCH_UNSCHEDULED",
      title: "Date annulée par l’organisateur",
      body: `${await matchLabel(matchId)} : le match est à reprogrammer.`,
      href: `/matchs/${matchId}`,
    },
  );

  redirect(`/matchs/${matchId}`);
}