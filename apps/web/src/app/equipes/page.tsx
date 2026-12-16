import Link from "next/link";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { PAGE_SIZE, parsePage } from "@/lib/pagination";
import { Avatar } from "@/components/avatar";
import { AutoSubmitForm } from "@/components/auto-submit-form";
import { FilterSelect, filterFieldClass } from "@/components/filter-select";
import { GameBadge } from "@/components/game-badge";
import { Pagination } from "@/components/pagination";

export const dynamic = "force-dynamic";

type Params = { q?: string; jeu?: string; page?: string };

const teamInclude = {
  game: true,
  gameMode: true,
  _count: { select: { members: { where: { leftAt: null } } } },
} as const;

type TeamItem = Prisma.TeamGetPayload<{ include: typeof teamInclude }>;

function TeamCard({ team }: { team: TeamItem }) {
  return (
    <Link
      href={`/equipes/${team.id}`}
      className="glow-card glass flex items-center gap-3 rounded-xl p-4"
      style={{ "--accent": team.themeColor ?? team.game.accentColor ?? "#8b5cf6" } as React.CSSProperties}
    >
      <Avatar name={team.name} size={52} color={team.themeColor} />
      <div className="min-w-0 flex-1">
        <p className="font-display truncate text-lg font-bold">{team.name}</p>
        <p className="truncate text-xs text-gray-400">{team.gameMode.name}</p>
        <div className="mt-1 flex items-center gap-2">
          <GameBadge name={team.game.name} accent={team.game.accentColor} />
          <span className="text-xs text-gray-500">{team._count.members} membre(s)</span>
        </div>
      </div>
    </Link>
  );
}

export default async function EquipesPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const session = await getSession();

  const q = (params.q ?? "").trim().slice(0, 60);
  const jeu = (params.jeu ?? "").trim().slice(0, 60);

  const filters: Prisma.TeamWhereInput[] = [];
  if (q) filters.push({ name: { contains: q, mode: "insensitive" } });
  if (jeu) filters.push({ game: { slug: jeu } });
  const where: Prisma.TeamWhereInput = { AND: filters };

  const total = await prisma.team.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(parsePage(params.page), totalPages);

  const showMine = Boolean(session) && page === 1 && !q && !jeu;

  const [teams, games, mine] = await Promise.all([
    prisma.team.findMany({
      where,
      include: teamInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.game.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { slug: true, name: true },
    }),
    showMine && session
      ? prisma.team.findMany({
          where: {
            members: {
              some: { leftAt: null, player: { userId: session.user.id } },
            },
          },
          include: teamInclude,
          orderBy: { name: "asc" },
        })
      : Promise.resolve([] as TeamItem[]),
  ]);

  return (
    <main className="mx-auto min-h-screen max-w-6xl p-6 text-white">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold uppercase">
            Les <span className="text-gradient">équipes</span>
          </h1>
          <p className="mt-1 text-gray-400">Trouve une équipe ou crée la tienne.</p>
        </div>
        <Link
          href={session ? "/equipes/nouvelle" : "/inscription"}
          className="btn-neon rounded-lg px-5 py-2.5 text-sm font-bold uppercase tracking-wide"
        >
          Créer une équipe
        </Link>
      </div>

      <AutoSubmitForm action="/equipes" className="glass mt-6 flex flex-wrap gap-2 rounded-xl p-3">
        <input
          name="q"
          defaultValue={q}
          placeholder="Rechercher une équipe…"
          className={`${filterFieldClass} w-full sm:w-72`}
        />
        <FilterSelect
          name="jeu"
          value={jeu}
          placeholder="Tous les jeux"
          options={games.map((g) => ({ value: g.slug, label: g.name }))}
        />
        <button
          type="submit"
          className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold hover:bg-blue-400"
        >
          Rechercher
        </button>
        {(q || jeu) && (
          <Link
            href="/equipes"
            className="rounded-md border border-blue-500/30 px-4 py-2 text-sm text-gray-300 hover:bg-blue-500/10"
          >
            Réinitialiser
          </Link>
        )}
      </AutoSubmitForm>

      {showMine && (
        <>
          <h2 className="mt-8 text-xl font-bold uppercase">Mes équipes</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mine.length === 0 && (
              <li className="text-gray-400">Tu n’es dans aucune équipe.</li>
            )}
            {mine.map((t) => (
              <li key={t.id}>
                <TeamCard team={t} />
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="mt-8 text-xl font-bold uppercase">Toutes les équipes</h2>
      <p className="mt-1 text-sm text-gray-400">
        {total} équipe(s){totalPages > 1 ? ` · page ${page} sur ${totalPages}` : ""}
      </p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {teams.length === 0 && (
          <li className="text-gray-400">Aucune équipe ne correspond à ta recherche.</li>
        )}
        {teams.map((t) => (
          <li key={t.id}>
            <TeamCard team={t} />
          </li>
        ))}
      </ul>

      <Pagination basePath="/equipes" params={{ q, jeu }} page={page} totalPages={totalPages} />
    </main>
  );
}