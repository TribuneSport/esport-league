import { prisma } from "@esport/database";

export const dynamic = "force-dynamic";

function formatSize(min: number, max: number) {
  return min === max ? `${min} joueur(s)` : `${min} à ${max} joueurs`;
}

export default async function Home() {
  const games = await prisma.game.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    include: { modes: { orderBy: { sortOrder: "asc" } } },
  });

  return (
    <main className="min-h-screen bg-[#0a1128] p-8 text-white">
      <h1 className="text-4xl font-bold text-blue-400">Esport League</h1>
      <p className="mt-2 text-gray-300">
        Plateforme de compétitions e-sport multijeux
      </p>
      <h2 className="mt-10 text-xl font-semibold">Jeux disponibles</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => (
          <li
            key={game.id}
            className="rounded-lg border border-blue-500/30 bg-[#111a3a] p-4"
          >
            <p className="font-semibold">{game.name}</p>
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