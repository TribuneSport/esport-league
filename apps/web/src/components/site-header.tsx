import Link from "next/link";
import { getSession } from "@/lib/session";
import { SiteNav } from "@/components/site-nav";
import { SignOutButton } from "@/components/sign-out-button";

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="sticky top-0 z-40 border-b border-blue-500/20 bg-[#0a1128]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-5">
          <Link
            href="/"
            className="text-lg font-bold text-blue-400 transition-colors hover:text-blue-300"
          >
            Esport League
          </Link>
          <SiteNav />
        </div>

        <div className="flex items-center gap-3 text-sm">
          {session ? (
            <>
              <span className="text-gray-300">
                Connecté : <strong>{session.user.name}</strong>
              </span>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/connexion" className="text-blue-300 underline">
                Connexion
              </Link>
              <Link
                href="/inscription"
                className="rounded-md bg-blue-500 px-3 py-1.5 font-semibold text-white transition-colors hover:bg-blue-400"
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