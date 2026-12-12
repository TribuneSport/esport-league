import Link from "next/link";
import { prisma } from "@esport/database";
import {
  finishCompetition,
  reopenCompetition,
} from "@/app/competitions/[id]/cloture/actions";

export async function ProgressSection({
  competition,
  isAdmin,
}: {
  competition: { id: string; status: string };
  isAdmin: boolean;
}) {
  if (competition.status !== "IN_PROGRESS" && competition.status !== "FINISHED") {
    return null;
  }

  const [total, validated, remaining] = await Promise.all([
    prisma.match.count({ where: { competitionId: competition.id } }),
    prisma.match.count({
      where: { competitionId: competition.id, status: "VALIDATED" },
    }),
    prisma.match.count({
      where: {
        competitionId: competition.id,
        status: { notIn: ["VALIDATED", "CANCELLED", "FORFEIT"] },
      },
    }),
  ]);
  if (total === 0) return null;

  const percent = Math.round((validated / total) * 100);

  return (
    <section>
      <h2 className="mt-8 text-xl font-semibold">Avancement</h2>
      <p className="mt-1 text-sm text-gray-300">
        {validated} match(s) validé(s) sur {total} ({percent} %).
      </p>
      <div className="mt-2 h-2 max-w-xl overflow-hidden rounded-full bg-blue-500/20">
        <div className="h-full bg-blue-400" style={{ width: `${percent}%` }} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Link
          href={`/competitions/${competition.id}/classement`}
          className="text-sm text-blue-300 underline"
        >
          Voir le classement
        </Link>

        {isAdmin && competition.status === "IN_PROGRESS" && remaining === 0 && (
          <form action={finishCompetition}>
            <input type="hidden" name="competitionId" value={competition.id} />
            <button
              type="submit"
              className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold hover:bg-blue-400"
            >
              Clôturer la compétition
            </button>
          </form>
        )}

        {isAdmin && competition.status === "IN_PROGRESS" && remaining > 0 && (
          <span className="text-sm text-gray-400">
            Clôture possible quand tous les matchs sont validés ({remaining} restant(s)).
          </span>
        )}

        {isAdmin && competition.status === "FINISHED" && (
          <form action={reopenCompetition}>
            <input type="hidden" name="competitionId" value={competition.id} />
            <button
              type="submit"
              className="rounded-md border border-blue-500/40 px-4 py-2 text-sm text-blue-200 hover:bg-blue-500/10"
            >
              Rouvrir la compétition
            </button>
          </form>
        )}
      </div>
    </section>
  );
}