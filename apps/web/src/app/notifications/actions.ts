"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";

export async function markAllRead() {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/notifications");
}