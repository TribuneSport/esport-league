import { NextResponse } from "next/server";
import { prisma } from "@esport/database";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ count: 0 });
  const count = await prisma.notification.count({
    where: { userId: session.user.id, readAt: null },
  });
  return NextResponse.json({ count }, { headers: { "Cache-Control": "no-store" } });
}