"use server";

import { redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";
import { isReadableOnDark, normalizeHexColor } from "@/lib/color";
import { getRosterConstraints } from "@/lib/roster";

function fail(teamId: string, message: string): never {
  redirect(`/equipes/${teamId}?erreur=${encodeURIComponent(message)}`);
}

async function requireCaptain(teamId: string) {
  const user = await requireUser();

  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: { gameMode: true },
  });
  if (!team) redirect("/equipes");

  const captain = await prisma.teamMember.findFirst({
    where: {
      teamId,
      role: "CAPTAIN",
      leftAt: null,
      player: { userId: user.id },
    },
  });
  if (!captain) fail(teamId, "Seul le capitaine peut gérer l’équipe.");

  return { user, team, captain };
}

export async function addPlayer(formData: FormData) {
  const teamId = String(formData.get("teamId") ?? "");
  const { team } = await requireCaptain(teamId);

  const nickname = String(formData.get("nickname") ?? "").trim();
  const inGameId = String(formData.get("inGameId") ?? "").trim();
  const role =
    String(formData.get("role") ?? "") === "SUBSTITUTE" ? "SUBSTITUTE" : "PLAYER";

  if (nickname.length < 2 || nickname.length > 30) {
    fail(teamId, "Le pseudo doit contenir entre 2 et 30 caractères.");
  }
  if (inGameId.length > 50) {
    fail(teamId, "L’identifiant de jeu est trop long (50 caractères maximum).");
  }

  const activeCount = await prisma.teamMember.count({
    where: { teamId, leftAt: null },
  });
  if (activeCount >= team.gameMode.maxTeamSize) {
    fail(
      teamId,
      `L’effectif maximum de ce mode est atteint (${team.gameMode.maxTeamSize}).`,
    );
  }

  const duplicate = await prisma.teamMember.findFirst({
    where: {
      teamId,
      leftAt: null,
      player: { nickname: { equals: nickname, mode: "insensitive" } },
    },
  });
  if (duplicate) fail(teamId, "Un joueur de l’équipe porte déjà ce pseudo.");

  const constraints = await getRosterConstraints(teamId);
  if (activeCount >= constraints.maxTotal) {
    fail(
      teamId,
      `L’équipe est inscrite à une compétition qui limite l’effectif à ${constraints.maxTotal} joueurs (remplaçants inclus).`,
    );
  }
  if (role === "SUBSTITUTE" && constraints.maxSubstitutes !== null) {
    const substituteCount = await prisma.teamMember.count({
      where: { teamId, leftAt: null, role: "SUBSTITUTE" },
    });
    if (substituteCount >= constraints.maxSubstitutes) {
      fail(
        teamId,
        `L’équipe est inscrite à une compétition qui limite les remplaçants à ${constraints.maxSubstitutes}.`,
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    const player = await tx.player.create({
      data: { gameId: team.gameId, nickname, inGameId: inGameId || null },
    });
    await tx.teamMember.create({
      data: { teamId, playerId: player.id, role },
    });
  });

  redirect(`/equipes/${teamId}`);
}

export async function removeMember(formData: FormData) {
  const teamId = String(formData.get("teamId") ?? "");
  const memberId = String(formData.get("memberId") ?? "");
  await requireCaptain(teamId);

  const member = await prisma.teamMember.findFirst({
    where: { id: memberId, teamId, leftAt: null },
  });
  if (!member) fail(teamId, "Membre introuvable.");
  const removeConstraints = await getRosterConstraints(teamId);
  const currentCount = await prisma.teamMember.count({
    where: { teamId, leftAt: null },
  });
  if (currentCount - 1 < removeConstraints.minTotal) {
    fail(
      teamId,
      `Retirer ce joueur placerait l’équipe sous l’effectif minimum (${removeConstraints.minTotal}) d’une compétition à laquelle elle est inscrite.`,
    );
  }
  if (member.role === "CAPTAIN") {
    fail(
      teamId,
      "Le capitaine ne peut pas être retiré. Désigne d’abord un autre capitaine.",
    );
  }

  await prisma.teamMember.update({
    where: { id: member.id },
    data: { leftAt: new Date() },
  });

  redirect(`/equipes/${teamId}`);
}

export async function makeCaptain(formData: FormData) {
  const teamId = String(formData.get("teamId") ?? "");
  const memberId = String(formData.get("memberId") ?? "");
  const { captain } = await requireCaptain(teamId);

  const target = await prisma.teamMember.findFirst({
    where: { id: memberId, teamId, leftAt: null },
    include: { player: true },
  });
  if (!target) fail(teamId, "Membre introuvable.");
  if (target.role === "CAPTAIN") fail(teamId, "Ce joueur est déjà capitaine.");
  if (!target.player.userId) {
    fail(
      teamId,
      "Ce joueur n’a pas de compte : il ne peut pas devenir capitaine.",
    );
  }

  await prisma.$transaction([
    prisma.teamMember.update({
      where: { id: captain.id },
      data: { role: "PLAYER" },
    }),
    prisma.teamMember.update({
      where: { id: target.id },
      data: { role: "CAPTAIN" },
    }),
  ]);

  redirect(`/equipes/${teamId}`);
}

export async function updateTeamTheme(formData: FormData) {
  const teamId = String(formData.get("teamId") ?? "");
  await requireCaptain(teamId);

  if (formData.get("reset")) {
    await prisma.team.update({
      where: { id: teamId },
      data: { themeColor: null },
    });
    redirect(`/equipes/${teamId}`);
  }

  const color = normalizeHexColor(String(formData.get("themeColor") ?? ""));
  if (!color) fail(teamId, "Couleur invalide.");
  if (!isReadableOnDark(color)) {
    fail(
      teamId,
      "Cette couleur est trop sombre pour le thème du site : choisis une teinte plus claire.",
    );
  }

  await prisma.team.update({
    where: { id: teamId },
    data: { themeColor: color },
  });

  redirect(`/equipes/${teamId}`);
}