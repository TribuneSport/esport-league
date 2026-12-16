import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { loadStandings } from "@/lib/standings";
import { AutoRefresh } from "@/components/auto-refresh";

export const dynamic = "force-dynamic";

const tiebreakerLabels: Record<string, string> = {
  goal_difference: "différence de score",
  round_difference: "différence de rounds",
  map_difference: "différence de maps",
  game_difference: "différence de games",
  score_difference: "différence de score",
  goals_for: "score marqué",
  score_for: "score marqué",
  wins: "nombre de victoires",
  head_to_head: "confrontations directes",
};

const formStyles: Record<string, string> = {
  W: "bg-green-600",
  D: "bg-gray-500",
  L: "bg-red-600",
};

export default async function ClassementPage({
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
    select: {
      id: true,
      name: true,
      format: true,
      status: true,
      gameId: true,
      pointsWin: true,
      pointsDraw: true,
      pointsLoss: true,
    },
  });
  if (!competition) notFound();

  const isLeague =
    competition.format === "LEAGUE" || competition.format === "LEAGUE_HOME_AWAY";

  const data = isLeague ? await loadStandings(competition) : null;

  const th = "px-2 py-2 text-right font-medium";
  const td = "px-2 py-2 text-right";

  return (
    <main className="min-h-screen p-8 text-white">
      <Link
        href={`/competitions/${competition.id}`}
        className="text-sm text-blue-300 underline"
      >
        ← {competition.name}
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-blue-400">Classement</h1>
      <AutoRefresh seconds={15} />

      {!isLeague && (
        <p className="mt-6 text-gray-400">
          Une coupe à élimination directe se suit sur son tableau, pas sur un classement.
        </p>
      )}

      {data && (
        <>
          <p className="mt-2 text-sm text-gray-400">
            {data.validatedMatches} match(s) validé(s) sur {data.totalMatches}.
            Barème : {competition.pointsWin} · {competition.pointsDraw} ·{" "}
            {competition.pointsLoss}. Départage :{" "}
            {data.tiebreakers.map((k) => tiebreakerLabels[k] ?? k).join(", ")}.
          </p>

          {competition.status === "FINISHED" && data.rows.length > 0 && (
            <p className="mt-4 inline-block rounded-md border border-yellow-500/40 bg-yellow-500/10 px-4 py-2 text-yellow-200">
              Champion : <strong>{data.rows[0].name}</strong>
            </p>
          )}

          <div className="mt-6 overflow-x-auto rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)]">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className="text-gray-400">
                <tr className="border-b border-blue-500/20">
                  <th className="px-2 py-2 text-left font-medium">#</th>
                  <th className="px-2 py-2 text-left font-medium">Équipe</th>
                  <th className={th}>J</th>
                  <th className={th}>V</th>
                  <th className={th}>N</th>
                  <th className={th}>D</th>
                  <th className={th}>Marqués</th>
                  <th className={th}>Encaissés</th>
                  <th className={th}>Diff.</th>
                  <th className={th}>Pts</th>
                  <th className="px-2 py-2 text-left font-medium">Forme</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 && (
                  <tr>
                    <td colSpan={11} className="px-2 py-4 text-gray-400">
                      Aucune équipe dans cette compétition pour le moment.
                    </td>
                  </tr>
                )}
                {data.rows.map((row, index) => (
                  <tr key={row.teamId} className="border-b border-blue-500/10">
                    <td className="px-2 py-2 text-left text-gray-400">{index + 1}</td>
                    <td className="px-2 py-2 text-left font-semibold">
                      <Link href={`/equipes/${row.teamId}`} className="hover:underline">
                        {row.name}
                      </Link>
                    </td>
                    <td className={td}>{row.played}</td>
                    <td className={td}>{row.wins}</td>
                    <td className={td}>{row.draws}</td>
                    <td className={td}>{row.losses}</td>
                    <td className={td}>{row.scoreFor}</td>
                    <td className={td}>{row.scoreAgainst}</td>
                    <td className={td}>
                      {row.difference > 0 ? "+" : ""}
                      {row.difference}
                    </td>
                    <td className={td + " font-bold text-blue-200"}>{row.points}</td>
                    <td className="px-2 py-2 text-left">
                      <span className="flex gap-1">
                        {row.form.map((f, i) => (
                          <span
                            key={i}
                            className={`inline-block h-5 w-5 rounded text-center text-xs leading-5 ${formStyles[f]}`}
                          >
                            {f === "W" ? "V" : f === "D" ? "N" : "D"}
                          </span>
                        ))}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.scorers.length > 0 && (
            <>
              <h2 className="mt-10 text-xl font-semibold">Meilleurs buteurs</h2>
              <div className="mt-3 max-w-xl overflow-x-auto rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)]">
                <table className="w-full text-sm">
                  <thead className="text-gray-400">
                    <tr className="border-b border-blue-500/20">
                      <th className="px-2 py-2 text-left font-medium">#</th>
                      <th className="px-2 py-2 text-left font-medium">Joueur</th>
                      <th className="px-2 py-2 text-left font-medium">Équipe</th>
                      <th className={th}>Buts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.scorers.map((s, index) => (
                      <tr
                        key={`${s.playerId}-${s.teamId}`}
                        className="border-b border-blue-500/10"
                      >
                        <td className="px-2 py-2 text-left text-gray-400">{index + 1}</td>
                        <td className="px-2 py-2 text-left font-semibold">{s.name}</td>
                        <td className="px-2 py-2 text-left text-gray-300">{s.teamName}</td>
                        <td className={td + " font-bold text-blue-200"}>{s.goals}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}