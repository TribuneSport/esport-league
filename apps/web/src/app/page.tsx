import Link from "next/link";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { statusLabels } from "@/lib/labels";
import { AutoRefresh } from "@/components/auto-refresh";
import { Avatar } from "@/components/avatar";
import { FeaturedMatch } from "@/components/featured-match";
import { GameCover } from "@/components/game-cover";
import { MatchCard } from "@/components/match-card";
import { ResultsTicker } from "@/components/results-ticker";
import { VisitorLanding } from "@/components/visitor-landing";
import { TournamentCard } from "@/components/tournament-card";

export const dynamic = "force-dynamic";

const publicCompetition: Prisma.CompetitionWhereInput = {
  visibility: "PUBLIC",
  status: { in: ["IN_PROGRESS", "FINISHED"] },
};

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="glass rounded-xl p-4">
      <p className="font-display text-4xl font-extrabold text-gradient">{value}</p>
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
      <h2 className="font-display text-xl font-bold uppercase tracking-wide">
        {title}
      </h2>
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
    scorerGroups,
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
      take: 10,
    }),
    prisma.matchGoal.groupBy({
      by: ["playerId"],
      where: {
        playerId: { not: null },
        match: { competition: publicCompetition },
      },
      _count: { playerId: true },
      orderBy: { _count: { playerId: "desc" } },
      take: 5,
    }),
  ]);

  const scorerIds = scorerGroups.flatMap((g) => (g.playerId ? [g.playerId] : []));
  const scorerPlayers = scorerIds.length
    ? await prisma.player.findMany({
        where: { id: { in: scorerIds } },
        select: { id: true, nickname: true },
      })
    : [];
  const nickById = new Map(scorerPlayers.map((p) => [p.id, p.nickname]));
  const scorers = scorerGroups.flatMap((g) =>
    g.playerId
      ? [
          {
            id: g.playerId,
            name: nickById.get(g.playerId) ?? "Joueur",
            goals: g._count.playerId,
          },
        ]
      : [],
  );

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

  const nextMatch = upcoming[0];
  const lastResult = results[0];
  const featured = nextMatch ?? lastResult;

  return (
    <main className="min-h-screen text-white">
      <AutoRefresh seconds={15} />

      {featured ? (
        <FeaturedMatch
          href={`/matchs/${featured.id}`}
          tag={nextMatch ? "Match à la une" : "Dernier résultat"}
          competitionName={featured.competition.name}
          homeName={featured.homeTeam?.name ?? "À définir"}
          awayName={featured.awayTeam?.name ?? "À définir"}
          homeColor={featured.homeTeam?.themeColor}
          awayColor={featured.awayTeam?.themeColor}
          scheduledAt={featured.scheduledAt}
          score={
            !nextMatch && featured.homeScore !== null && featured.awayScore !== null
              ? { home: featured.homeScore, away: featured.awayScore }
              : null
          }
        />
      ) : (
        <section className="hero-bg border-b border-blue-500/20">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">
              Tournois et championnats e-sport
            </p>
            <h1 className="font-display mt-3 max-w-3xl text-4xl font-extrabold uppercase leading-tight sm:text-5xl">
              Organise, joue et suis{" "}
              <span className="text-gradient">tous les tournois</span> de jeux vidéo
            </h1>
            <p className="mt-4 max-w-2xl text-gray-300">
              Calendriers, scores validés par les deux équipes, preuves vidéo,
              classements et résultats en direct, pour plus de {gameCount} jeux.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/competitions"
                className="btn-neon rounded-lg px-5 py-2.5 font-bold uppercase tracking-wide"
              >
                Voir les compétitions
              </Link>
              <Link
                href={session ? "/organisations" : "/inscription"}
                className="rounded-lg border border-blue-400/40 px-5 py-2.5 font-semibold text-blue-100 hover:bg-blue-500/10"
              >
                {session ? "Organiser un tournoi" : "Créer un compte gratuit"}
              </Link>
            </div>
          </div>
        </section>
      )}

      <ResultsTicker items={tickerItems} />

      {!session && <VisitorLanding gameCount={gameCount} />}

      <div className="mx-auto max-w-6xl p-6">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Jeux disponibles" value={gameCount} />
          <Stat label="Équipes" value={teamCount} />
          <Stat label="Compétitions en cours" value={runningCount} />
          <Stat label="Matchs joués" value={playedCount} />
        </section>

        <div className="mt-10 grid gap-8 lg:grid-cols-[2fr_1fr]">
          <section>
            <SectionTitle title="Tournois à venir" href="/competitions" />
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {competitions.length === 0 && (
                <li className="text-gray-400">Aucune compétition ouverte pour le moment.</li>
              )}
              {competitions.map((c) => (
                <li key={c.id}>
                  <TournamentCard
                    href={`/competitions/${c.id}`}
                    name={c.name}
                    gameName={c.game.name}
                    accent={c.game.accentColor}
                    modeName={c.gameMode.name}
                    registered={c._count.registrations}
                    max={c.maxTeams}
                    statusLabel={statusLabels[c.status] ?? c.status}
                    startsAt={c.startsAt}
                  />
                </li>
              ))}
            </ul>
          </section>

          <section>
            <SectionTitle title="Meilleurs buteurs" />
            <div className="glass mt-3 rounded-xl p-4">
              <p className="text-xs text-gray-400">
                Tous les tournois publics confondus
              </p>
              <ol className="mt-3 space-y-3">
                {scorers.length === 0 && (
                  <li className="text-sm text-gray-400">
                    Pas encore de buts validés.
                  </li>
                )}
                {scorers.map((s, i) => (
                  <li key={s.id} className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-500/20 text-sm font-bold text-blue-200">
                      {i + 1}
                    </span>
                    <Avatar name={s.name} size={34} />
                    <span className="flex-1 truncate font-semibold">{s.name}</span>
                    <span className="font-display text-xl font-extrabold text-gradient">
                      {s.goals}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>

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
            title="Notre collection de jeux"
            href="/jeux"
            linkLabel={`Voir les ${gameCount} jeux`}
          />
          <div className="snap-row mt-3">
            {topGames.map((game) => (
              <Link
                key={game.id}
                href={`/jeux/${game.slug}`}
                className="glow-card glass block w-44 rounded-xl p-2"
                style={{ "--accent": game.accentColor ?? "#8b5cf6" } as React.CSSProperties}
              >
                <GameCover name={game.name} accent={game.accentColor} className="h-28" />
                <p className="font-display mt-2 truncate px-1 text-sm font-bold">
                  {game.name}
                </p>
                <p className="truncate px-1 pb-1 text-xs text-gray-400">
                  {game.category}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}