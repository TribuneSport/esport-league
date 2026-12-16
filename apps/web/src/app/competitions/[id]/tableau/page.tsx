import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { formatParis } from "@/lib/datetime";
import { Avatar } from "@/components/avatar";
import { AutoRefresh } from "@/components/auto-refresh";

export const dynamic = "force-dynamic";

const statusLabels: Record<string, string> = {
  TO_SCHEDULE: "À programmer",
  SCHEDULED: "Programmé",
  AWAITING_RESULT: "Score attendu",
  VERIFICATION_NEEDED: "Vérification",
  DISPUTED: "Litige",
  VALIDATED: "Terminé",
  FORFEIT: "Forfait",
  CANCELLED: "Annulé",
};

type TeamLite = { id: string; name: string; themeColor: string | null } | null;

function TeamRow({
  team,
  score,
  winner,
  decided,
}: {
  team: TeamLite;
  score: number | null;
  winner: boolean;
  decided: boolean;
}) {
  return (
    <div className={`flex items-center gap-2 px-3 py-2 ${winner ? "bg-blue-500/15" : ""}`}>
      {team ? (
        <Avatar name={team.name} size={22} color={team.themeColor} />
      ) : (
        <span className="h-[22px] w-[22px] rounded-md bg-blue-500/10" />
      )}
      <span
        className={`min-w-0 flex-1 truncate ${
          team
            ? winner
              ? "font-bold text-white"
              : decided
                ? "text-gray-500"
                : "text-gray-200"
            : "italic text-gray-500"
        }`}
      >
        {team?.name ?? "À déterminer"}
      </span>
      {score !== null && (
        <span
          className={`font-display font-bold tabular-nums ${
            winner ? "text-white" : "text-gray-400"
          }`}
        >
          {score}
        </span>
      )}
    </div>
  );
}

export default async function TableauPage({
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
    select: { id: true, name: true, format: true },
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

  const total = rounds.length;
  const rows = total > 0 ? Math.pow(2, total - 1) : 0;
  const finalMatch = total > 0 ? rounds[total - 1].matches[0] : undefined;
  const champion =
    finalMatch &&
    finalMatch.status === "VALIDATED" &&
    finalMatch.homeScore !== null &&
    finalMatch.awayScore !== null
      ? finalMatch.homeScore > finalMatch.awayScore
        ? finalMatch.homeTeam
        : finalMatch.awayTeam
      : null;

  const columns = `repeat(${total}, minmax(14rem, 1fr))`;

  return (
    <main className="mx-auto min-h-screen max-w-6xl p-6 text-white">
      <AutoRefresh seconds={15} />
      <Link
        href={`/competitions/${competition.id}`}
        className="text-sm text-blue-300 underline"
      >
        ← {competition.name}
      </Link>
      <h1 className="mt-4 text-3xl font-extrabold uppercase">
        Tableau de la <span className="text-gradient">coupe</span>
      </h1>

      {competition.format !== "KNOCKOUT" && (
        <p className="mt-6 text-gray-400">
          Cette compétition n’est pas une coupe à élimination directe.{" "}
          <Link href={`/competitions/${competition.id}/classement`} className="text-blue-300 underline">
            Voir le classement
          </Link>
        </p>
      )}

      {competition.format === "KNOCKOUT" && total === 0 && (
        <p className="mt-6 text-gray-400">
          Le tableau sera disponible après la validation du tirage.
        </p>
      )}

      {champion && (
        <div className="hero-bg mt-6 flex items-center gap-4 rounded-xl border border-yellow-500/40 p-5">
          <Avatar name={champion.name} size={56} color={champion.themeColor} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-yellow-300">
              Champion
            </p>
            <p className="font-display text-2xl font-extrabold">{champion.name}</p>
          </div>
        </div>
      )}

      {competition.format === "KNOCKOUT" && total > 0 && (
        <div className="mt-6 overflow-x-auto rounded-xl border border-blue-500/20 bg-[color:var(--el-surface-2)]/60 p-4">
          <div style={{ minWidth: `${total * 15}rem` }}>
            <div className="grid" style={{ gridTemplateColumns: columns }}>
              {rounds.map((r) => (
                <p
                  key={r.id}
                  className="font-display px-3 pb-3 text-center text-sm font-bold uppercase tracking-wide text-blue-200"
                >
                  {r.name}
                </p>
              ))}
            </div>

            <div
              className="grid"
              style={{
                gridTemplateColumns: columns,
                gridTemplateRows: `repeat(${rows}, minmax(5.75rem, auto))`,
              }}
            >
              {rounds.flatMap((r) =>
                r.matches.map((m) => {
                  const span = Math.pow(2, r.number - 1);
                  const decided =
                    m.status === "VALIDATED" && m.homeScore !== null && m.awayScore !== null;
                  const homeWins = decided && (m.homeScore as number) > (m.awayScore as number);
                  const awayWins = decided && (m.awayScore as number) > (m.homeScore as number);
                  const cell = [
                    "bracket-cell",
                    r.number > 1 ? "bracket-in" : "",
                    r.number < total
                      ? m.position % 2 === 0
                        ? "bracket-out-top"
                        : "bracket-out-bottom"
                      : "",
                  ].join(" ");

                  return (
                    <div
                      key={m.id}
                      className={cell}
                      style={{
                        gridColumn: r.number,
                        gridRow: `${m.position * span + 1} / span ${span}`,
                      }}
                    >
                      <Link
                        href={`/matchs/${m.id}`}
                        className="glow-card glass block w-full overflow-hidden rounded-lg text-sm"
                      >
                        <TeamRow
                          team={m.homeTeam}
                          score={decided ? m.homeScore : null}
                          winner={homeWins}
                          decided={decided}
                        />
                        <div className="border-t border-blue-500/20" />
                        <TeamRow
                          team={m.awayTeam}
                          score={decided ? m.awayScore : null}
                          winner={awayWins}
                          decided={decided}
                        />
                        <p className="border-t border-blue-500/10 px-3 py-1 text-[11px] text-gray-500">
                          {m.scheduledAt && m.status === "SCHEDULED"
                            ? formatParis(m.scheduledAt)
                            : (statusLabels[m.status] ?? m.status)}
                        </p>
                      </Link>
                    </div>
                  );
                }),
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}