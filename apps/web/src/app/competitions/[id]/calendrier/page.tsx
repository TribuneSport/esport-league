import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { formatParis } from "@/lib/datetime";
import { AutoRefresh } from "@/components/auto-refresh";

export const dynamic = "force-dynamic";

const matchStatusLabels: Record<string, string> = {
  TO_SCHEDULE: "À programmer",
  SCHEDULED: "Programmé",
  AWAITING_RESULT: "Résultat à saisir",
  VERIFICATION_NEEDED: "Vérification nécessaire",
  DISPUTED: "Litige",
  VALIDATED: "Validé",
  FORFEIT: "Forfait",
  CANCELLED: "Annulé",
};

export default async function CalendrierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();

  const access: Prisma.CompetitionWhereInput[] = [
    { visibility: "PUBLIC", status: { not: "DRAFT" } },
  ];
  if (session) {
    access.push({
      organization: { members: { some: { userId: session.user.id } } },
    });
  }

  const competition = await prisma.competition.findFirst({
    where: { id, OR: access },
    select: { id: true, name: true },
  });
  if (!competition) notFound();

  const rounds = await prisma.round.findMany({
    where: { competitionId: id },
    orderBy: { number: "asc" },
    include: {
      matches: {
        orderBy: { position: "asc" },
        include: { homeTeam: true, awayTeam: true },
      },
    },
  });

  return (
    <main className="min-h-screen p-8 text-white">
      <Link
        href={`/competitions/${competition.id}`}
        className="text-sm text-blue-300 underline"
      >
        ← {competition.name}
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-blue-400">Calendrier</h1>
      <AutoRefresh seconds={15} />

      {rounds.length === 0 && (
        <p className="mt-6 text-gray-400">
          Le calendrier sera disponible après la validation du tirage.
        </p>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {rounds.map((round) => (
          <div
            key={round.id}
            className="rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4"
          >
            <h2 className="text-lg font-semibold text-blue-200">{round.name}</h2>
            <ul className="mt-3 space-y-2">
              {round.matches.map((m) => (
                <li key={m.id}>
                  <Link
                    href={`/matchs/${m.id}`}
                    className="flex items-center justify-between gap-3 rounded-md px-2 py-1 text-sm hover:bg-blue-500/10"
                  >
                    <span>
                      {m.homeTeam?.name ?? "À définir"}
                      <span className="text-gray-500"> vs </span>
                      {m.awayTeam?.name ?? "À définir"}
                    </span>
                    <span className="whitespace-nowrap text-xs text-gray-400">
                      {m.status === "VALIDATED" && m.homeScore !== null && m.awayScore !== null ? m.homeScore + " - " + m.awayScore : m.scheduledAt ? formatParis(m.scheduledAt) : (matchStatusLabels[m.status] ?? m.status)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </main>
  );
}