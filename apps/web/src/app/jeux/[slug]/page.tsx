import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@esport/database";

export const dynamic = "force-dynamic";

function formatSize(min: number, max: number) {
  return min === max ? `${min} joueur(s)` : `${min} à ${max} joueurs`;
}

export default async function JeuPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const game = await prisma.game.findUnique({
    where: { slug },
    include: {
      modes: { orderBy: { sortOrder: "asc" } },
      teams: {
        orderBy: { createdAt: "desc" },
        include: {
          gameMode: true,
          members: { where: { leftAt: null }, select: { id: true } },
        },
      },
    },
  });

  if (!game || !game.isActive) notFound();

  return (
    <main className="min-h-screen p-8 text-white">
      <Link href="/" className="text-sm text-blue-300 underline">
        ← Accueil
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-blue-400">{game.name}</h1>
      {game.category && <p className="text-gray-400">{game.category}</p>}

      <h2 className="mt-8 text-xl font-semibold">Modes de jeu</h2>
      <ul className="mt-3 max-w-xl space-y-2">
        {game.modes.map((mode) => (
          <li
            key={mode.id}
            className="rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-3"
          >
            <p className="font-semibold">{mode.name}</p>
            <p className="text-sm text-gray-400">
              {formatSize(mode.minTeamSize, mode.maxTeamSize)}
              {mode.description ? ` · ${mode.description}` : ""}
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">
          Équipes ({game.teams.length})
        </h2>
        <Link
          href="/equipes/nouvelle"
          className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold hover:bg-blue-400"
        >
          Créer une équipe
        </Link>
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {game.teams.length === 0 && (
          <li className="text-gray-400">
            Aucune équipe pour ce jeu pour le moment.
          </li>
        )}
        {game.teams.map((team) => (
          <li key={team.id}>
            <Link
              href={`/equipes/${team.id}`}
              className="block rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4 hover:border-blue-400"
            >
              <p className="font-semibold">{team.name}</p>
              <p className="text-sm text-gray-400">
                {team.gameMode.name} · {team.members.length} membre(s)
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}