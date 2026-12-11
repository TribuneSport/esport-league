import Link from "next/link";
import { headers } from "next/headers";
import { prisma } from "@esport/database";
import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";

export const dynamic = "force-dynamic";

function formatSize(min: number, max: number) {
  return min === max ? `${min} joueur(s)` : `${min} à ${max} joueurs`;
}

export default async function Home() {
  const session = await auth.api.getSession({ headers: await headers() });

  const games = await prisma.game.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    include: { modes: { orderBy: { sortOrder: "asc" } } },
  });

  return (
    <main className="min-h-screen bg-[#0a1128] p-8 text-white">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-blue-400">Esport League</h1>
          <p className="mt-2 text-gray-300">
            Plateforme de compétitions e-sport multijeux
          </p>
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
                className="rounded-md bg-blue-500 px-3 py-1 font-semibold hover:bg-blue-400"
              >
                S'inscrire
              </Link>
            </>
          )}
        </div>
      </div>

      <nav className="mt-8 flex gap-4 text-sm"><Link href="/equipes" className="text-blue-300 underline">Équipes</Link><Link href="/competitions" className="text-blue-300 underline">Compétitions</Link><Link href="/organisations" className="text-blue-300 underline">Organisations</Link></nav>
      <h2 className="mt-10 text-xl font-semibold">Jeux disponibles</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => (
          <li
            key={game.id}
            className="rounded-lg border border-blue-500/30 bg-[#111a3a] p-4"
          >
            <Link href={`/jeux/${game.slug}`} className="font-semibold text-white hover:text-blue-300 hover:underline">{game.name}</Link>
            <p className="text-sm text-gray-400">{game.category}</p>
            <ul className="mt-3 space-y-1">
              {game.modes.map((mode) => (
                <li key={mode.id} className="text-sm text-blue-200">
                  {mode.name}
                  <span className="text-gray-400">
                    {" "}
                    · {formatSize(mode.minTeamSize, mode.maxTeamSize)}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </main>
  );
}