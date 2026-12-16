import Link from "next/link";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { formatLabels, statusLabels } from "@/lib/labels";
import { AutoRefresh } from "@/components/auto-refresh";

export const dynamic = "force-dynamic";

export default async function CompetitionsPage() {
  const session = await getSession();

  const access: Prisma.CompetitionWhereInput[] = [
    { visibility: "PUBLIC", status: { not: "DRAFT" } },
  ];
  if (session) {
    access.push({
      organization: { members: { some: { userId: session.user.id } } },
    });
  }

  const competitions = await prisma.competition.findMany({
    where: { OR: access },
    include: { organization: true, game: true, gameMode: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="min-h-screen p-8 text-white">
      <Link href="/" className="text-sm text-blue-300 underline">
        ← Accueil
      </Link>
      <AutoRefresh seconds={15} />
      <h1 className="mt-4 text-3xl font-bold text-blue-400">Compétitions</h1>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {competitions.length === 0 && (
          <li className="text-gray-400">Aucune compétition pour le moment.</li>
        )}
        {competitions.map((c) => (
          <li key={c.id}>
            <Link
              href={`/competitions/${c.id}`}
              className="block rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4 hover:border-blue-400"
            >
              <p className="font-semibold">{c.name}</p>
              <p className="text-sm text-blue-200">
                {c.game.name} · {c.gameMode.name}
              </p>
              <p className="text-sm text-gray-400">
                {formatLabels[c.format] ?? c.format} ·{" "}
                {statusLabels[c.status] ?? c.status}
              </p>
              <p className="text-xs text-gray-500">{c.organization.name}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}