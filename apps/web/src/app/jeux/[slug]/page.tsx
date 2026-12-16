import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, Prisma } from "@esport/database";
import { statusLabels } from "@/lib/labels";
import { Avatar } from "@/components/avatar";
import { GameCover } from "@/components/game-cover";
import { TournamentCard } from "@/components/tournament-card";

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
    include: { modes: { orderBy: { sortOrder: "asc" } } },
  });
  if (!game || !game.isActive) notFound();

  const publicWhere: Prisma.CompetitionWhereInput = {
    gameId: game.id,
    visibility: "PUBLIC",
    status: { not: "DRAFT" },
  };

  const [competitions, competitionCount, teams, teamCount] = await Promise.all([
    prisma.competition.findMany({
      where: publicWhere,
      include: {
        game: true,
        gameMode: true,
        _count: { select: { registrations: { where: { status: "ACCEPTED" } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.competition.count({ where: publicWhere }),
    prisma.team.findMany({
      where: { gameId: game.id },
      include: { gameMode: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.team.count({ where: { gameId: game.id } }),
  ]);

  const accent = game.accentColor ?? "#8b5cf6";

  return (
    <main className="mx-auto min-h-screen max-w-6xl p-6 text-white">
      <section
        className="relative overflow-hidden rounded-2xl border p-6 sm:p-8"
        style={{ borderColor: `${accent}55` }}
      >
        <div className="grid items-center gap-6 sm:grid-cols-[14rem_1fr]">
          <GameCover name={game.name} accent={accent} className="h-40" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: accent }}>
              {game.category}
            </p>
            <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{game.name}</h1>
            <div className="mt-3 flex flex-wrap gap-1">
              {game.platforms.map((p) => (
                <span key={p} className="rounded bg-blue-500/10 px-2 py-0.5 text-xs text-blue-200">
                  {p}
                </span>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-sm">
              <span className="text-gray-300">{competitionCount} tournoi(s)</span>
              <span className="text-gray-500">·</span>
              <span className="text-gray-300">{teamCount} équipe(s)</span>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href={`/competitions?jeu=${game.slug}`}
                className="btn-neon rounded-lg px-5 py-2.5 text-sm font-bold uppercase tracking-wide"
              >
                Voir les tournois
              </Link>
              <Link
                href="/equipes/nouvelle"
                className="rounded-lg border border-blue-400/40 px-5 py-2.5 text-sm font-semibold text-blue-100 hover:bg-blue-500/10"
              >
                Créer une équipe
              </Link>
              <Link
                href="/organisations"
                className="rounded-lg border border-blue-400/40 px-5 py-2.5 text-sm font-semibold text-blue-100 hover:bg-blue-500/10"
              >
                Organiser un tournoi
              </Link>
            </div>
          </div>
        </div>
      </section>

      <h2 className="mt-10 text-xl font-bold uppercase">Modes de jeu</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {game.modes.map((mode) => (
          <li key={mode.id} className="glass rounded-xl p-4">
            <p className="font-bold">{mode.name}</p>
            <p className="text-sm text-gray-400">
              {formatSize(mode.minTeamSize, mode.maxTeamSize)}
              {mode.description ? ` · ${mode.description}` : ""}
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex items-end justify-between gap-3">
        <h2 className="text-xl font-bold uppercase">Tournois récents</h2>
        {competitionCount > competitions.length && (
          <Link href={`/competitions?jeu=${game.slug}`} className="text-sm text-blue-300 hover:underline">
            Tout voir →
          </Link>
        )}
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {competitions.length === 0 && (
          <li className="text-gray-400">Aucun tournoi public pour ce jeu pour le moment.</li>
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

      <div className="mt-10 flex items-end justify-between gap-3">
        <h2 className="text-xl font-bold uppercase">Équipes récentes</h2>
        {teamCount > teams.length && (
          <Link href={`/equipes?jeu=${game.slug}`} className="text-sm text-blue-300 hover:underline">
            Tout voir →
          </Link>
        )}
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {teams.length === 0 && (
          <li className="text-gray-400">Aucune équipe pour ce jeu pour le moment.</li>
        )}
        {teams.map((t) => (
          <li key={t.id}>
            <Link
              href={`/equipes/${t.id}`}
              className="glow-card glass flex items-center gap-3 rounded-xl p-3"
            >
              <Avatar name={t.name} size={40} color={t.themeColor} />
              <div className="min-w-0">
                <p className="truncate font-bold">{t.name}</p>
                <p className="truncate text-xs text-gray-400">{t.gameMode.name}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}