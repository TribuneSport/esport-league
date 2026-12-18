import { prisma } from "@esport/database";
import { sendPush } from "@/lib/push";

export type NotificationContent = {
  type: string;
  title: string;
  body?: string;
  href?: string;
};

type Options = NotificationContent & { exceptUserId?: string };

async function insert(
  userIds: Array<string | null | undefined>,
  content: Options,
) {
  const ids = [
    ...new Set(
      userIds.filter(
        (id): id is string => typeof id === "string" && id !== content.exceptUserId,
      ),
    ),
  ];
  if (ids.length === 0) return;
  await prisma.notification.createMany({
    data: ids.map((userId) => ({
      userId,
      type: content.type,
      title: content.title,
      body: content.body ?? null,
      href: content.href ?? null,
    })),
  });
  await sendPush(ids, { title: content.title, body: content.body, href: content.href });
}

/** Prévient les joueurs (ou seulement les capitaines) d'une ou plusieurs équipes. */
export async function notifyTeams(
  teamIds: string[],
  options: Options & { captainsOnly?: boolean },
) {
  if (teamIds.length === 0) return;
  try {
    const members = await prisma.teamMember.findMany({
      where: {
        teamId: { in: teamIds },
        leftAt: null,
        ...(options.captainsOnly ? { role: "CAPTAIN" as const } : {}),
        player: { userId: { not: null } },
      },
      select: { player: { select: { userId: true } } },
    });
    await insert(
      members.map((m) => m.player.userId),
      options,
    );
  } catch (error) {
    console.error("Notification non enregistrée", error);
  }
}

/** Prévient les administrateurs d'une organisation. */
export async function notifyOrgAdmins(organizationId: string, options: Options) {
  try {
    const admins = await prisma.organizationMember.findMany({
      where: { organizationId },
      select: { userId: true },
    });
    await insert(
      admins.map((a) => a.userId),
      options,
    );
  } catch (error) {
    console.error("Notification non enregistrée", error);
  }
}

export async function teamName(teamId: string): Promise<string> {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { name: true },
  });
  return team?.name ?? "Équipe";
}

export async function matchLabel(matchId: string, withScore = false): Promise<string> {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    select: {
      homeScore: true,
      awayScore: true,
      homeTeam: { select: { name: true } },
      awayTeam: { select: { name: true } },
    },
  });
  if (!match) return "Match";
  const home = match.homeTeam?.name ?? "À déterminer";
  const away = match.awayTeam?.name ?? "À déterminer";
  if (withScore && match.homeScore !== null && match.awayScore !== null) {
    return `${home} ${match.homeScore}–${match.awayScore} ${away}`;
  }
  return `${home} vs ${away}`;
}

export function formatParis(date: Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}