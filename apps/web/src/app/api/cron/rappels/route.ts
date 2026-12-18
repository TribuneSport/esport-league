import { NextResponse } from "next/server";
import { prisma } from "@esport/database";
import { formatParis, matchLabel, notifyTeams } from "@/lib/notifications";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const now = new Date();
  const horizon = new Date(now.getTime() + 36 * 60 * 60 * 1000);

  const matches = await prisma.match.findMany({
    where: {
      status: "SCHEDULED",
      scheduledAt: { gt: now, lte: horizon },
      reminderSentAt: null,
      homeTeamId: { not: null },
      awayTeamId: { not: null },
      competition: { status: "IN_PROGRESS" },
    },
    select: { id: true, homeTeamId: true, awayTeamId: true, scheduledAt: true },
  });

  let sent = 0;
  for (const m of matches) {
    const claimed = await prisma.match.updateMany({
      where: { id: m.id, reminderSentAt: null },
      data: { reminderSentAt: now },
    });
    if (claimed.count === 0 || !m.homeTeamId || !m.awayTeamId || !m.scheduledAt) continue;

    await notifyTeams([m.homeTeamId, m.awayTeamId], {
      type: "MATCH_REMINDER",
      title: "Ton match approche",
      body: `${await matchLabel(m.id)} · ${formatParis(m.scheduledAt)}`,
      href: `/matchs/${m.id}`,
    });
    sent += 1;
  }

  return NextResponse.json({ checked: matches.length, sent });
}