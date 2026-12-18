import Link from "next/link";
import { getSession } from "@/lib/session";
import { SiteNav } from "@/components/site-nav";
import { SignOutButton } from "@/components/sign-out-button";
import { Avatar } from "@/components/avatar";
import { NotificationBell } from "@/components/notification-bell";

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="sticky top-0 z-40 border-b border-blue-500/20 bg-[color:var(--el-bg)]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-5">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 text-sm font-black text-[color:var(--el-bg)]">
              EL
            </span>
            <span className="font-display text-lg font-extrabold tracking-wide">
              <span className="text-gradient">ESPORT</span>{" "}
              <span className="text-white">LEAGUE</span>
            </span>
          </Link>
          <SiteNav />
        </div>

        <form action="/recherche" method="get" role="search" className="hidden lg:block">
          <input
            name="q"
            placeholder="Rechercher…"
            aria-label="Rechercher"
            className="w-56 rounded-full border border-blue-500/30 bg-[color:var(--el-surface-2)] px-4 py-1.5 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-400"
          />
        </form>

        <div className="flex items-center gap-3 text-sm">
          {session ? (
            <>
              <NotificationBell userId={session.user.id} />
              <span className="flex items-center gap-2 text-gray-300">
                <Avatar name={session.user.name} size={28} />
                <strong className="hidden sm:inline">{session.user.name}</strong>
              </span>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/connexion" className="text-blue-300 hover:underline">
                Connexion
              </Link>
              <Link
                href="/inscription"
                className="rounded-md bg-gradient-to-r from-blue-500 to-cyan-500 px-3 py-1.5 font-semibold text-white transition hover:brightness-110"
              >
                S’inscrire
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}