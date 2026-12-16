import Link from "next/link";
import { prisma } from "@esport/database";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

type TeamItem = {
  id: string;
  name: string;
  game: { name: string };
  gameMode: { name: string };
  members: unknown[];
};

function TeamCard({ team }: { team: TeamItem }) {
  return (
    <li>
      <Link
        href={`/equipes/${team.id}`}
        className="block rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4 hover:border-blue-400"
      >
        <p className="font-semibold">{team.name}</p>
        <p className="text-sm text-blue-200">{team.game.name}</p>
        <p className="text-sm text-gray-400">
          {team.gameMode.name} · {team.members.length} membre(s)
        </p>
      </Link>
    </li>
  );
}

export default async function EquipesPage() {
  const session = await getSession();

  const teams = await prisma.team.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      game: true,
      gameMode: true,
      members: {
        where: { leftAt: null },
        select: { id: true, player: { select: { userId: true } } },
      },
    },
  });

  const mine = session
    ? teams.filter((t) =>
        t.members.some((m) => m.player.userId === session.user.id),
      )
    : [];

  return (
    <main className="min-h-screen p-8 text-white">
      <Link href="/" className="text-sm text-blue-300 underline">
        ← Accueil
      </Link>
      <div className="mt-4 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-blue-400">Équipes</h1>
        <Link
          href={session ? "/equipes/nouvelle" : "/connexion"}
          className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold hover:bg-blue-400"
        >
          Créer une équipe
        </Link>
      </div>

      {session && (
        <>
          <h2 className="mt-8 text-xl font-semibold">Mes équipes</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mine.length === 0 && (
              <li className="text-gray-400">Tu n’es dans aucune équipe.</li>
            )}
            {mine.map((t) => (
              <TeamCard key={t.id} team={t} />
            ))}
          </ul>
        </>
      )}

      <h2 className="mt-8 text-xl font-semibold">Toutes les équipes</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {teams.length === 0 && (
          <li className="text-gray-400">Aucune équipe pour le moment.</li>
        )}
        {teams.map((t) => (
          <TeamCard key={t.id} team={t} />
        ))}
      </ul>
    </main>
  );
}