import { NextResponse } from "next/server";
import { prisma } from "@esport/database";
import { getSession } from "@/lib/session";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/connexion", request.url));

  const notification = await prisma.notification.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!notification) return NextResponse.redirect(new URL("/notifications", request.url));

  if (!notification.readAt) {
    await prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
  }
  const href =
    notification.href && notification.href.startsWith("/") && !notification.href.startsWith("//")
      ? notification.href
      : "/notifications";
  return NextResponse.redirect(new URL(href, request.url));
}