"use server";

import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";

export async function savePushSubscription(input: {
  endpoint: string;
  p256dh: string;
  auth: string;
}) {
  const user = await requireUser();
  const { endpoint, p256dh, auth } = input;
  if (!endpoint.startsWith("https://") || endpoint.length > 1000) return;
  if (!p256dh || !auth || p256dh.length > 300 || auth.length > 100) return;

  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: { userId: user.id, p256dh, auth },
    create: { userId: user.id, endpoint, p256dh, auth },
  });
}

export async function removePushSubscription(endpoint: string) {
  const user = await requireUser();
  await prisma.pushSubscription.deleteMany({ where: { endpoint, userId: user.id } });
}