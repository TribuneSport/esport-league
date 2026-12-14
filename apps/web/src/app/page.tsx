import Link from "next/link";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { statusLabels } from "@/lib/labels";
import { AutoRefresh } from "@/components/auto-refresh";
import { GameBadge } from "@/components/game-badge";
import { MatchCard } from "@/components/match-card";
import { ResultsTicker } from "@/components/results-ticker";

export const dynamic = "force-dynamic";

const publicCompetition: Prisma.CompetitionWhereInput = {
  visibility: "PUBLIC",
  status: { in: ["IN_PROGRESS", "FINISHED"] },
};

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="glass rounded-xl p-4">
      <p className="text-3xl font-extrabold text-gradient">{value}</p>
      <p className="text-sm text-gray-400">{label}</p>
    </div>
  );
}

function SectionTitle({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <h2 className="text-xl font-bold">{title}</h2>
      {href && (
        <Link href={href} className="text-sm text-blue-300 hover:underline">
          {linkLabel ?? "Voir tout"} →
        </Link>
      )}
    </div>
  );
}

export default async function Home() {
  const session = await getSession();
  const now = new Date();

  const matchInclude = {
    homeTeam: true,
    awayTeam: true,
    competition: {
      select: { name: true, game: { select: { accentColor: true } } },
    },
  } as const;

  const [
    teamCount,
    gameCount,
    runningCount,
    playedCount,
    competitions,
    upcoming,
    results,
    topGames,
  ] = await Promise.all([
    prisma.team.count(),
    prisma.game.count({ where: { isActive: true } }),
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
        _count: { select: { registrations: { where: { status: "ACCEPTED" } } } },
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
      orderBy: [{ competitions: { _count: "desc" } }, { name: "asc" }],
      include: { _count: { select: { competitions: true } } },
      take: 8,
    }),
  ]);

  const tickerItems = results.flatMap((m) =>
    m.homeTeam && m.awayTeam && m.homeScore !== null && m.awayScore !== null
      ? [
          {
            id: m.id,
            home: m.homeTeam.name,
            away: m.awayTeam.name,
            homeScore: m.homeScore,
            awayScore: m.awayScore,
          },
        ]
      : [],
  );

  return (
    <main className="min-h-screen text-white">
      <AutoRefresh seconds={15} />

      <section className="hero-bg border-b border-blue-500/20">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">
            Tournois et championnats e-sport
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
            Organise, joue et suis <span className="text-gradient">tous les tournois</span>{" "}
            de jeux vidéo.
          </h1>
          <p className="mt-4 max-w-2xl text-gray-300">
            Calendriers, scores validés par les deux équipes, preuves vidéo,
            classements et résultats en direct, pour plus de {gameCount} jeux.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/competitions"
              className="rounded-md bg-gradient-to-r from-blue-500 to-cyan-500 px-5 py-2.5 font-semibold transition hover:brightness-110"
            >
              Voir les compétitions
            </Link>
            <Link
              href={session ? "/organisations" : "/inscription"}
              className="rounded-md border border-blue-400/40 px-5 py-2.5 font-semibold text-blue-100 transition hover:bg-blue-500/10"
            >
              {session ? "Organiser un tournoi" : "Créer un compte gratuit"}
            </Link>
          </div>
        </div>
        <ResultsTicker items={tickerItems} />
      </section>

      <div className="mx-auto max-w-6xl p-6">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Jeux disponibles" value={gameCount} />
          <Stat label="Équipes" value={teamCount} />
          <Stat label="Compétitions en cours" value={runningCount} />
          <Stat label="Matchs joués" value={playedCount} />
        </section>

        <section className="mt-10">
          <SectionTitle title="Compétitions à suivre" href="/competitions" />
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {competitions.length === 0 && (
              <li className="text-gray-400">Aucune compétition ouverte pour le moment.</li>
            )}
            {competitions.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/competitions/${c.id}`}
                  className="glow-card glass block rounded-xl p-4"
                  style={{ "--accent": c.game.accentColor ?? "#3b82f6" } as React.CSSProperties}
                >
                  <GameBadge name={c.game.name} accent={c.game.accentColor} />
                  <p className="mt-3 text-lg font-bold">{c.name}</p>
                  <p className="text-sm text-gray-400">{c.gameMode.name}</p>
                  <div className="mt-3 flex items-center justify-between text-xs text-gray-300">
                    <span>{statusLabels[c.status] ?? c.status}</span>
                    <span>
                      {c._count.registrations} / {c.maxTeams} équipes
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-blue-500/15">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, Math.round((c._count.registrations / c.maxTeams) * 100))}%`,
                        backgroundColor: c.game.accentColor ?? "#3b82f6",
                      }}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <section>
            <SectionTitle title="Prochains matchs" />
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {upcoming.length === 0 && (
                <li className="text-gray-400">Aucun match programmé pour le moment.</li>
              )}
              {upcoming.map((m) => (
                <li key={m.id}>
                  <MatchCard
                    href={`/matchs/${m.id}`}
                    homeName={m.homeTeam?.name ?? "À définir"}
                    homeColor={m.homeTeam?.themeColor}
                    awayName={m.awayTeam?.name ?? "À définir"}
                    awayColor={m.awayTeam?.themeColor}
                    homeScore={m.homeScore}
                    awayScore={m.awayScore}
                    status={m.status}
                    scheduledAt={m.scheduledAt}
                    subtitle={m.competition.name}
                    accent={m.competition.game.accentColor}
                  />
                </li>
              ))}
            </ul>
          </section>

          <section>
            <SectionTitle title="Derniers résultats" />
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {results.length === 0 && (
                <li className="text-gray-400">Aucun résultat validé pour le moment.</li>
              )}
              {results.map((m) => (
                <li key={m.id}>
                  <MatchCard
                    href={`/matchs/${m.id}`}
                    homeName={m.homeTeam?.name ?? "À définir"}
                    homeColor={m.homeTeam?.themeColor}
                    awayName={m.awayTeam?.name ?? "À définir"}
                    awayColor={m.awayTeam?.themeColor}
                    homeScore={m.homeScore}
                    awayScore={m.awayScore}
                    status={m.status}
                    scheduledAt={m.scheduledAt}
                    subtitle={m.competition.name}
                    accent={m.competition.game.accentColor}
                  />
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="mt-10">
          <SectionTitle
            title="Jeux populaires"
            href="/jeux"
            linkLabel={`Voir les ${gameCount} jeux`}
          />
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {topGames.map((game) => (
              <li key={game.id}>
                <Link
                  href={`/jeux/${game.slug}`}
                  className="glow-card glass block rounded-xl p-4"
                  style={{ "--accent": game.accentColor ?? "#3b82f6" } as React.CSSProperties}
                >
                  <span
                    className="mb-3 block h-1 w-10 rounded-full"
                    style={{ backgroundColor: game.accentColor ?? "#3b82f6" }}
                  />
                  <p className="font-bold">{game.name}</p>
                  <p className="text-sm text-gray-400">{game.category}</p>
                  <p className="mt-2 text-xs text-gray-500">
                    {game._count.competitions} compétition(s)
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}