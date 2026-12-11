"use server";

import { redirect } from "next/navigation";
import { prisma, Prisma } from "@esport/database";
import { requireUser } from "@/lib/session";

function fail(message: string): never {
  redirect("/equipes/nouvelle?erreur=" + encodeURIComponent(message));
}

export async function createTeam(formData: FormData) {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "")
    .trim()
    .slice(0, 500);
  const gameModeId = String(formData.get("gameModeId") ?? "");

  if (name.length < 2 || name.length > 40) {
    fail("Le nom de l’équipe doit contenir entre 2 et 40 caractères.");
  }

  const mode = await prisma.gameMode.findUnique({ where: { id: gameModeId } });
  if (!mode) fail("Choisis un jeu et un mode.");

  let teamId = "";
  try {
    const team = await prisma.$transaction(async (tx) => {
      const player = await tx.player.upsert({
        where: { userId_gameId: { userId: user.id, gameId: mode.gameId } },
        update: {},
        create: { userId: user.id, gameId: mode.gameId, nickname: user.name },
      });
      const created = await tx.team.create({
        data: {
          gameId: mode.gameId,
          gameModeId: mode.id,
          name,
          description: description || null,
          createdById: user.id,
        },
      });
      await tx.teamMember.create({
        data: { teamId: created.id, playerId: player.id, role: "CAPTAIN" },
      });
      return created;
    });
    teamId = team.id;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      fail("Une équipe porte déjà ce nom pour ce jeu.");
    }
    throw e;
  }

  redirect(`/equipes/${teamId}`);
}