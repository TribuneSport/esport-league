import Link from "next/link";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { statusLabels } from "@/lib/labels";
import { Avatar } from "@/components/avatar";
import { filterFieldClass } from "@/components/filter-select";
import { GameBadge } from "@/components/game-badge";
import { TournamentCard } from "@/components/tournament-card";

export const dynamic = "force-dynamic";

function Section({
  title,
  href,
  count,
  children,
}: {
  title: string;
  href: string;
  count: number;
  children: React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <section className="mt-8">
      <div className="flex items-end justify-between gap-3">
        <h2 className="text-xl font-bold uppercase">{title}</h2>
        <Link href={href} className="text-sm text-blue-300 hover:underline">
          Tout voir →
        </Link>
      </div>
      {children}
    </section>
  );
}

export default async function RecherchePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q: raw } = await searchParams;
  const q = (raw ?? "").trim().slice(0, 60);
  const session = await getSession();

  let competitions: Awaited<ReturnType<typeof findCompetitions>> = [];
  let teams: Awaited<ReturnType<typeof findTeams>> = [];
  let games: Awaited<ReturnType<typeof findGames>> = [];
  let organizations: Awaited<ReturnType<typeof findOrganizations>> = [];

  function findCompetitions() {
    const access: Prisma.CompetitionWhereInput[] = [
      { visibility: "PUBLIC", status: { not: "DRAFT" } },
    ];
    if (session) {
      access.push({
        organization: { members: { some: { userId: session.user.id } } },
      });
    }
    return prisma.competition.findMany({
      where: {
        AND: [
          { OR: access },
          {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { organization: { name: { contains: q, mode: "insensitive" } } },
            ],
          },
        ],
      },
      include: {
        game: true,
        gameMode: true,
        _count: { select: { registrations: { where: { status: "ACCEPTED" } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    });
  }

  function findTeams() {
    return prisma.team.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      include: { game: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    });
  }

  function findGames() {
    return prisma.game.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { category: { contains: q, mode: "insensitive" } },
        ],
      },
      orderBy: { name: "asc" },
      take: 6,
    });
  }

  function findOrganizations() {
    return prisma.organization.findMany({
      where: {
        status: "ACTIVE",
        name: { contains: q, mode: "insensitive" },
        competitions: { some: { visibility: "PUBLIC", status: { not: "DRAFT" } } },
      },
      orderBy: { name: "asc" },
      take: 6,
    });
  }

  if (q.length >= 2) {
    [competitions, teams, games, organizations] = await Promise.all([
      findCompetitions(),
      findTeams(),
      findGames(),
      findOrganizations(),
    ]);
  }

  const nothing =
    q.length >= 2 &&
    competitions.length + teams.length + games.length + organizations.length === 0;
  const qs = encodeURIComponent(q);

  return (
    <main className="mx-auto min-h-screen max-w-6xl p-6 text-white">
      <h1 className="text-3xl font-extrabold uppercase">
        <span className="text-gradient">Recherche</span>
      </h1>

      <form action="/recherche" method="get" className="mt-4 flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Tournoi, équipe, jeu, organisateur…"
          className={`${filterFieldClass} w-full max-w-lg`}
        />
        <button
          type="submit"
          className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold hover:bg-blue-400"
        >
          Rechercher
        </button>
      </form>

      {q.length < 2 && (
        <p className="mt-6 text-gray-400">Saisis au moins 2 caractères pour lancer la recherche.</p>
      )}
      {nothing && (
        <p className="mt-6 text-gray-400">Aucun résultat pour « {q} ».</p>
      )}

      <Section title="Compétitions" href={`/competitions?q=${qs}`} count={competitions.length}>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
      </Section>

      <Section title="Équipes" href={`/equipes?q=${qs}`} count={teams.length}>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((t) => (
            <li key={t.id}>
              <Link
                href={`/equipes/${t.id}`}
                className="glow-card glass flex items-center gap-3 rounded-xl p-4"
              >
                <Avatar name={t.name} size={44} color={t.themeColor} />
                <div className="min-w-0">
                  <p className="truncate font-bold">{t.name}</p>
                  <GameBadge name={t.game.name} accent={t.game.accentColor} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Jeux" href={`/jeux?q=${qs}`} count={games.length}>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((g) => (
            <li key={g.id}>
              <Link
                href={`/jeux/${g.slug}`}
                className="glow-card glass block rounded-xl p-4"
                style={{ "--accent": g.accentColor ?? "#8b5cf6" } as React.CSSProperties}
              >
                <p className="font-bold">{g.name}</p>
                <p className="text-sm text-gray-400">{g.category}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Organisateurs" href={`/recherche?q=${qs}`} count={organizations.length}>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {organizations.map((o) => (
            <li key={o.id}>
              <Link
                href={`/organisateurs/${o.slug}`}
                className="glow-card glass flex items-center gap-3 rounded-xl p-4"
              >
                <Avatar name={o.name} size={44} />
                <p className="truncate font-bold">{o.name}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </main>
  );
}