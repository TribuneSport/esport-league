import Link from "next/link";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { formatParis } from "@/lib/datetime";
import { statusLabels } from "@/lib/labels";
import { AutoRefresh } from "@/components/auto-refresh";

export const dynamic = "force-dynamic";

const publicCompetition: Prisma.CompetitionWhereInput = {
  visibility: "PUBLIC",
  status: { in: ["IN_PROGRESS", "FINISHED"] },
};

function formatSize(min: number, max: number) {
  return min === max ? `${min} joueur(s)` : `${min} à ${max} joueurs`;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-blue-500/30 bg-[#111a3a] p-4 transition hover:-translate-y-0.5 hover:border-blue-400">
      <p className="text-3xl font-bold text-blue-300">{value}</p>
      <p className="text-sm text-gray-400">{label}</p>
    </div>
  );
}

export default async function Home() {
  const session = await getSession();
  const now = new Date();

  const matchInclude = {
    homeTeam: true,
    awayTeam: true,
    competition: { select: { name: true } },
  } as const;

  const [teamCount, runningCount, playedCount, competitions, upcoming, results, games] =
    await Promise.all([
      prisma.team.count(),
      prisma.competition.count({
        where: { visibility: "PUBLIC", status: "IN_PROGRESS" },
      }),
      prisma.match.count({
        where: { status: "VALIDATED", competition: publicCompetition },
      }),
      prisma.competition.findMany({
        where: {
          visibility: "PUBLIC",
          status: { in: ["REGISTRATION_OPEN", "IN_PROGRESS"] },
        },
        include: {
          game: true,
          gameMode: true,
          _count: {
            select: { registrations: { where: { status: "ACCEPTED" } } },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.match.findMany({
        where: {
          status: "SCHEDULED",
          scheduledAt: { gte: now },
          competition: publicCompetition,
        },
        include: matchInclude,
        orderBy: { scheduledAt: "asc" },
        take: 6,
      }),
      prisma.match.findMany({
        where: { status: "VALIDATED", competition: publicCompetition },
        include: matchInclude,
        orderBy: { resultValidatedAt: "desc" },
        take: 6,
      }),
      prisma.game.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        include: { modes: { orderBy: { sortOrder: "asc" } } },
      }),
    ]);

  return (
    <main className="mx-auto min-h-screen max-w-6xl p-6 text-white">
      <AutoRefresh seconds={15} />

      <section className="rounded-xl border border-blue-500/30 bg-gradient-to-br from-[#111a3a] to-[#0a1128] p-8">
        <h1 className="text-4xl font-bold text-blue-400">Esport League</h1>
        <p className="mt-2 max-w-xl text-gray-300">
          La plateforme de compétitions e-sport multijeux : championnats,
          tournois, calendriers, résultats et classements.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/competitions"
            className="rounded-md bg-blue-500 px-4 py-2 font-semibold transition-colors hover:bg-blue-400"
          >
            Voir les compétitions
          </Link>
          {session ? (
            <Link
              href="/equipes/nouvelle"
              className="rounded-md border border-blue-500/40 px-4 py-2 text-blue-200 transition-colors hover:bg-blue-500/10"
            >
              Créer une équipe
            </Link>
          ) : (
            <Link
              href="/inscription"
              className="rounded-md border border-blue-500/40 px-4 py-2 text-blue-200 transition-colors hover:bg-blue-500/10"
            >
              Créer un compte
            </Link>
          )}
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Équipes" value={teamCount} />
        <Stat label="Compétitions en cours" value={runningCount} />
        <Stat label="Matchs joués" value={playedCount} />
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Compétitions à suivre</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {competitions.length === 0 && (
            <li className="text-gray-400">Aucune compétition ouverte pour le moment.</li>
          )}
          {competitions.map((c) => (
            <li key={c.id}>
              <Link
                href={`/competitions/${c.id}`}
                className="block rounded-lg border border-blue-500/30 bg-[#111a3a] p-4 transition hover:-translate-y-0.5 hover:border-blue-400"
              >
                <p className="font-semibold">{c.name}</p>
                <p className="text-sm text-blue-200">
                  {c.game.name} · {c.gameMode.name}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  {statusLabels[c.status] ?? c.status} · {c._count.registrations} /{" "}
                  {c.maxTeams} équipes
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-xl font-semibold">Prochains matchs</h2>
          <ul className="mt-3 space-y-2">
            {upcoming.length === 0 && (
              <li className="text-gray-400">Aucun match programmé pour le moment.</li>
            )}
            {upcoming.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/matchs/${m.id}`}
                  className="block rounded-lg border border-blue-500/30 bg-[#111a3a] p-3 transition hover:border-blue-400"
                >
                  <p className="font-semibold">
                    {m.homeTeam?.name ?? "?"}{" "}
                    <span className="text-gray-500">vs</span>{" "}
                    {m.awayTeam?.name ?? "?"}
                  </p>
                  <p className="text-xs text-gray-400">
                    {m.scheduledAt ? formatParis(m.scheduledAt) : ""} · {m.competition.name}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Derniers résultats</h2>
          <ul className="mt-3 space-y-2">
            {results.length === 0 && (
              <li className="text-gray-400">Aucun résultat validé pour le moment.</li>
            )}
            {results.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/matchs/${m.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-blue-500/30 bg-[#111a3a] p-3 transition hover:border-blue-400"
                >
                  <span>
                    <span className="font-semibold">{m.homeTeam?.name ?? "?"}</span>
                    <span className="text-gray-500"> vs </span>
                    <span className="font-semibold">{m.awayTeam?.name ?? "?"}</span>
                    <span className="block text-xs text-gray-400">
                      {m.competition.name}
                    </span>
                  </span>
                  <span className="text-xl font-bold text-blue-300">
                    {m.homeScore} - {m.awayScore}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Jeux disponibles</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => (
            <li
              key={game.id}
              className="rounded-lg border border-blue-500/30 bg-[#111a3a] p-4 transition hover:-translate-y-0.5 hover:border-blue-400"
            >
              <Link
                href={`/jeux/${game.slug}`}
                className="font-semibold text-white hover:text-blue-300 hover:underline"
              >
                {game.name}
              </Link>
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
      </section>
    </main>
  );
}