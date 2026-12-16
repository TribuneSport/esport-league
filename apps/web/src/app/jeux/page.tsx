import Link from "next/link";
import { prisma, Prisma } from "@esport/database";

export const dynamic = "force-dynamic";

const PLATFORMS = ["PC", "PlayStation", "Xbox", "Switch", "Mobile"];

type Params = { q?: string; categorie?: string; plateforme?: string };

function buildHref(current: Params, change: Partial<Params>): string {
  const next = { ...current, ...change };
  const search = new URLSearchParams();
  if (next.q) search.set("q", next.q);
  if (next.categorie) search.set("categorie", next.categorie);
  if (next.plateforme) search.set("plateforme", next.plateforme);
  const text = search.toString();
  return text ? `/jeux?${text}` : "/jeux";
}

function chipClass(active: boolean): string {
  return `rounded-full border px-3 py-1 text-sm transition-colors ${
    active
      ? "border-blue-400 bg-blue-500/20 text-blue-100"
      : "border-blue-500/30 text-gray-300 hover:bg-blue-500/10"
  }`;
}

export default async function JeuxPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 60);
  const categorie = params.categorie ?? "";
  const plateforme = params.plateforme ?? "";

  const where: Prisma.GameWhereInput = {
    isActive: true,
    ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
    ...(categorie ? { category: categorie } : {}),
    ...(plateforme ? { platforms: { has: plateforme } } : {}),
  };

  const [games, categoryRows] = await Promise.all([
    prisma.game.findMany({
      where,
      orderBy: { name: "asc" },
      include: { _count: { select: { competitions: true, modes: true } } },
    }),
    prisma.game.findMany({
      where: { isActive: true },
      select: { category: true },
      distinct: ["category"],
      orderBy: { category: "asc" },
    }),
  ]);

  const categories = categoryRows
    .map((r) => r.category)
    .filter((c): c is string => Boolean(c));
  const current: Params = { q, categorie, plateforme };

  return (
    <main className="mx-auto min-h-screen max-w-6xl p-6 text-white">
      <h1 className="text-3xl font-extrabold">
        Tous les <span className="text-gradient">jeux</span>
      </h1>
      <p className="mt-1 text-gray-400">
        Chaque jeu a ses modes, ses règles et ses compétitions.
      </p>

      <form action="/jeux" method="get" className="mt-5 flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Rechercher un jeu…"
          className="w-full max-w-sm rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-white outline-none focus:border-blue-400"
        />
        {categorie && <input type="hidden" name="categorie" value={categorie} />}
        {plateforme && <input type="hidden" name="plateforme" value={plateforme} />}
        <button
          type="submit"
          className="rounded-md bg-blue-500 px-4 py-2 font-semibold hover:bg-blue-400"
        >
          Rechercher
        </button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={buildHref(current, { categorie: "" })} className={chipClass(!categorie)}>
          Tous les genres
        </Link>
        {categories.map((c) => (
          <Link key={c} href={buildHref(current, { categorie: c })} className={chipClass(categorie === c)}>
            {c}
          </Link>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        <Link href={buildHref(current, { plateforme: "" })} className={chipClass(!plateforme)}>
          Toutes les plateformes
        </Link>
        {PLATFORMS.map((p) => (
          <Link key={p} href={buildHref(current, { plateforme: p })} className={chipClass(plateforme === p)}>
            {p}
          </Link>
        ))}
      </div>

      <p className="mt-5 text-sm text-gray-400">{games.length} jeu(x)</p>

      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {games.length === 0 && (
          <li className="text-gray-400">
            Aucun jeu ne correspond à cette recherche. Le jeu « Autre jeu
            (personnalisé) » permet d’organiser un tournoi sur n’importe quel
            titre.
          </li>
        )}
        {games.map((game) => (
          <li key={game.id}>
            <Link
              href={`/jeux/${game.slug}`}
              className="glow-card glass block h-full rounded-xl p-4"
              style={{ "--accent": game.accentColor ?? "#8b5cf6" } as React.CSSProperties}
            >
              <span
                className="mb-3 block h-1 w-10 rounded-full"
                style={{ backgroundColor: game.accentColor ?? "#8b5cf6" }}
              />
              <p className="text-lg font-bold">{game.name}</p>
              <p className="text-sm text-gray-400">{game.category}</p>
              <div className="mt-3 flex flex-wrap gap-1">
                {game.platforms.map((p) => (
                  <span
                    key={p}
                    className="rounded bg-blue-500/10 px-2 py-0.5 text-[11px] text-blue-200"
                  >
                    {p}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-xs text-gray-500">
                {game._count.modes} mode(s) · {game._count.competitions} compétition(s)
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}