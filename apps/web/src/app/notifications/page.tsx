import Link from "next/link";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";
import { AutoRefresh } from "@/components/auto-refresh";
import { formatParis } from "@/lib/notifications";
import { markAllRead } from "./actions";
import { PushToggle } from "@/components/push-toggle";

export const metadata = { title: "Notifications · Esport League" };

export default async function NotificationsPage() {
  const user = await requireUser();
  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const unread = notifications.filter((n) => !n.readAt).length;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">Notifications</h1>
          <p className="text-sm text-gray-400">
            {unread > 0 ? `${unread} non lue${unread > 1 ? "s" : ""}` : "Tu es à jour."}
          </p>
        </div>
        {unread > 0 && (
          <form action={markAllRead}>
            <button
              type="submit"
              className="rounded-md border border-blue-500/40 px-3 py-1.5 text-sm text-blue-200 hover:bg-blue-500/10"
            >
              Tout marquer comme lu
            </button>
          </form>
        )}
      </div>

      <PushToggle publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} />

      {notifications.length === 0 ? (
        <p className="rounded-xl border border-blue-500/20 bg-[color:var(--el-surface-2)] p-6 text-gray-400">
          Aucune notification pour l’instant. Tu seras prévenu ici des inscriptions, des
          matchs et des résultats.
        </p>
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => (
            <li key={n.id}>
              <Link
                href={`/notifications/ouvrir/${n.id}`}
                prefetch={false}
                className={`block rounded-xl border p-4 transition hover:border-blue-400/60 ${
                  n.readAt
                    ? "border-blue-500/15 bg-[color:var(--el-surface-2)]/50"
                    : "border-blue-400/50 bg-blue-500/10"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <strong className="text-white">
                    {!n.readAt && (
                      <span className="mr-2 inline-block h-2 w-2 rounded-full bg-cyan-400" />
                    )}
                    {n.title}
                  </strong>
                  <time className="shrink-0 text-xs text-gray-400">
                    {formatParis(n.createdAt)}
                  </time>
                </div>
                {n.body && <p className="mt-1 text-sm text-gray-300">{n.body}</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <AutoRefresh seconds={20} />
    </main>
  );
}