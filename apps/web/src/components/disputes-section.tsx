import Link from "next/link";
import { prisma } from "@esport/database";

const labels: Record<string, string> = {
  DISPUTED: "Litige",
  VERIFICATION_NEEDED: "Vérification nécessaire",
};

export async function DisputesSection({ competitionId }: { competitionId: string }) {
  const matches = await prisma.match.findMany({
    where: {
      competitionId,
      status: { in: ["DISPUTED", "VERIFICATION_NEEDED"] },
    },
    include: {
      homeTeam: true,
      awayTeam: true,
      round: true,
      _count: { select: { evidence: { where: { removedAt: null } } } },
    },
    orderBy: { updatedAt: "asc" },
  });
  if (matches.length === 0) return null;

  return (
    <section>
      <h2 className="mt-8 text-xl font-semibold text-red-300">
        Matchs à arbitrer ({matches.length})
      </h2>
      <ul className="mt-3 max-w-xl space-y-2">
        {matches.map((m) => (
          <li key={m.id}>
            <Link
              href={`/matchs/${m.id}#resultat`}
              className="flex items-center justify-between gap-3 rounded-lg border border-red-500/30 bg-[color:var(--el-surface)] p-3 hover:border-red-400"
            >
              <span>
                <span className="text-xs text-gray-400">{m.round.name} · </span>
                {m.homeTeam?.name ?? "?"} <span className="text-gray-500">vs</span>{" "}
                {m.awayTeam?.name ?? "?"}
              </span>
              <span className="text-right text-xs text-red-300">
                {labels[m.status] ?? m.status}
                <span className="block text-gray-400">
                  {m._count.evidence} preuve(s)
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}