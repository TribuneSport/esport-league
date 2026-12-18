import { prisma } from "@esport/database";
import { NotificationBellLink } from "@/components/notification-bell-link";

export async function NotificationBell({ userId }: { userId: string }) {
  let count = 0;
  try {
    count = await prisma.notification.count({ where: { userId, readAt: null } });
  } catch {
    count = 0;
  }
  return <NotificationBellLink initialCount={count} />;
}