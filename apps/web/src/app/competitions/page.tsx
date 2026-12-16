import Link from "next/link";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { statusLabels } from "@/lib/labels";
import { PAGE_SIZE, parsePage } from "@/lib/pagination";
import { AutoRefresh } from "@/components/auto-refresh";
import { AutoSubmitForm } from "@/components/auto-submit-form";
import { FilterSelect, filterFieldClass } from "@/components/filter-select";
import { Pagination } from "@/components/pagination";
import { TournamentCard } from "@/components/tournament-card";

export const dynamic = "force-dynamic";

const STATUS_FILTERS = ["REGISTRATION_OPEN", "IN_PROGRESS", "FINISHED"] as const;
const FORMAT_FILTERS = ["LEAGUE", "LEAGUE_HOME_AWAY", "KNOCKOUT"] as const;
const PLATFORMS = ["PC", "PlayStation", "Xbox", "Switch", "Mobile"] as const;
const SORTS = ["recent", "debut", "populaires"] as const;

type Params = {
  q?: string;
  jeu?: string;
  plateforme?: string;
  statut?: string;
  format?: string;
  tri?: string;
  page?: string;
};

function isOneOf<T extends string>(
  list: readonly T[],
  value: string | undefined,
): value is T {
  return value !== undefined && (list as readonly string[]).includes(value);
}

export default async function CompetitionsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const session = await getSession();

  const q = (params.q ?? "").trim().slice(0, 60);
  const jeu = (params.jeu ?? "").trim().slice(0, 60);
  const plateforme = isOneOf(PLATFORMS, params.plateforme) ? params.plateforme : "";
  const statut = isOneOf(STATUS_FILTERS, params.statut) ? params.statut : "";
  const format = isOneOf(FORMAT_FILTERS, params.format) ? params.format : "";
  const tri = isOneOf(SORTS, params.tri) ? params.tri : "recent";

  const access: Prisma.CompetitionWhereInput[] = [
    { visibility: "PUBLIC", status: { not: "DRAFT" } },
  ];
  if (session) {
    access.push({
      organization: { members: { some: { userId: session.user.id } } },
    });
  }

  const filters: Prisma.CompetitionWhereInput[] = [{ OR: access }];
  if (q) {
    filters.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { organization: { name: { contains: q, mode: "insensitive" } } },
      ],
    });
  }
  if (jeu) filters.push({ game: { slug: jeu } });
  if (plateforme) filters.push({ game: { platforms: { has: plateforme } } });
  if (statut) filters.push({ status: statut });
  if (format) filters.push({ format });
  const where: Prisma.CompetitionWhereInput = { AND: filters };

  const orderBy: Prisma.CompetitionOrderByWithRelationInput[] =
    tri === "debut"
      ? [{ startsAt: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }]
      : tri === "populaires"
        ? [{ registrations: { _count: "desc" } }, { createdAt: "desc" }]
        : [{ createdAt: "desc" }];

  const total = await prisma.competition.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(parsePage(params.page), totalPages);

  const [competitions, games] = await Promise.all([
    prisma.competition.findMany({
      where,
      include: {
        game: true,
        gameMode: true,
        _count: { select: { registrations: { where: { status: "ACCEPTED" } } } },
      },
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.game.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { slug: true, name: true },
    }),
  ]);

  const hasFilters = Boolean(q || jeu || plateforme || statut || format || tri !== "recent");

  return (
    <main className="mx-auto min-h-screen max-w-6xl p-6 text-white">
      <AutoRefresh seconds={30} />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold uppercase">
            Tous les <span className="text-gradient">tournois</span>
          </h1>
          <p className="mt-1 text-gray-400">
            Trouve ton prochain championnat ou ta prochaine coupe.
          </p>
        </div>
        <Link
          href="/organisations"
          className="btn-neon rounded-lg px-5 py-2.5 text-sm font-bold uppercase tracking-wide"
        >
          Organiser un tournoi
        </Link>
      </div>

      <AutoSubmitForm action="/competitions" className="glass mt-6 flex flex-wrap gap-2 rounded-xl p-3">
        <input
          name="q"
          defaultValue={q}
          placeholder="Rechercher un tournoi ou un organisateur…"
          className={`${filterFieldClass} w-full sm:w-72`}
        />
        <FilterSelect
          name="jeu"
          value={jeu}
          placeholder="Tous les jeux"
          options={games.map((g) => ({ value: g.slug, label: g.name }))}
        />
        <FilterSelect
          name="plateforme"
          value={plateforme}
          placeholder="Toutes plateformes"
          options={PLATFORMS.map((p) => ({ value: p, label: p }))}
        />
        <FilterSelect
          name="statut"
          value={statut}
          placeholder="Tous les statuts"
          options={STATUS_FILTERS.map((s) => ({ value: s, label: statusLabels[s] }))}
        />
        <FilterSelect
          name="format"
          value={format}
          placeholder="Tous les formats"
          options={[
            { value: "LEAGUE", label: "Championnat" },
            { value: "LEAGUE_HOME_AWAY", label: "Championnat aller-retour" },
            { value: "KNOCKOUT", label: "Coupe à élimination directe" },
          ]}
        />
        <FilterSelect
          name="tri"
          value={tri === "recent" ? "" : tri}
          placeholder="Plus récents"
          options={[
            { value: "debut", label: "Début le plus proche" },
            { value: "populaires", label: "Les plus populaires" },
          ]}
        />
        <button
          type="submit"
          className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold hover:bg-blue-400"
        >
          Rechercher
        </button>
        {hasFilters && (
          <Link
            href="/competitions"
            className="rounded-md border border-blue-500/30 px-4 py-2 text-sm text-gray-300 hover:bg-blue-500/10"
          >
            Réinitialiser
          </Link>
        )}
      </AutoSubmitForm>

      <p className="mt-5 text-sm text-gray-400">
        {total} compétition(s)
        {totalPages > 1 ? ` · page ${page} sur ${totalPages}` : ""}
      </p>

      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {competitions.length === 0 && (
          <li className="text-gray-400">
            Aucune compétition ne correspond à ta recherche.{" "}
            <Link href="/organisations" className="text-blue-300 underline">
              Crée la tienne
            </Link>
            .
          </li>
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

      <Pagination
        basePath="/competitions"
        params={{ q, jeu, plateforme, statut, format, tri: tri === "recent" ? "" : tri }}
        page={page}
        totalPages={totalPages}
      />
    </main>
  );
}