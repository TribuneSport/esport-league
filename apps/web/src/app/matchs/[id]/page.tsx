import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { formatParis } from "@/lib/datetime";
import { AutoRefresh } from "@/components/auto-refresh";
import {
  cancelProposals,
  chooseSlot,
  clearDateByOrganizer,
  confirmSlot,
  declineChoice,
  proposeSlots,
  rejectAllSlots,
  setDateByOrganizer,
} from "./actions";
import { MatchResultSection } from "@/components/match-result-section";
import { MatchEvidenceSection } from "@/components/match-evidence-section";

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

const primaryBtn =
  "rounded-md bg-blue-500 px-3 py-2 text-sm font-semibold hover:bg-blue-400";
const smallBtn =
  "rounded-md border border-blue-500/40 px-3 py-1 text-sm text-blue-200 hover:bg-blue-500/10";
const dangerBtn =
  "rounded-md border border-red-500/40 px-3 py-1 text-sm text-red-300 hover:bg-red-500/10";
const inputClass =
  "w-full rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-white outline-none focus:border-blue-400";

export default async function MatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { id } = await params;
  const { erreur } = await searchParams;
  const session = await getSession();

  const access: Prisma.CompetitionWhereInput[] = [
    { visibility: "PUBLIC", status: { not: "DRAFT" } },
  ];
  if (session) {
    access.push({
      organization: { members: { some: { userId: session.user.id } } },
    });
  }

  const match = await prisma.match.findFirst({
    where: { id, competition: { OR: access } },
    include: {
      competition: true,
      round: true,
      homeTeam: true,
      awayTeam: true,
      proposals: {
        where: { status: { in: ["OPEN", "CHOSEN"] } },
        orderBy: { startsAt: "asc" },
      },
    },
  });
  if (!match) notFound();

  const isAdmin = session
    ? Boolean(
        await prisma.organizationMember.findFirst({
          where: {
            organizationId: match.competition.organizationId,
            userId: session.user.id,
            role: { in: ["OWNER", "COMPETITION_ADMIN"] },
          },
        }),
      )
    : false;

  const teamIds = [match.homeTeamId, match.awayTeamId].filter(
    (x): x is string => x !== null,
  );
  const myTeamIds: string[] = session
    ? (
        await prisma.teamMember.findMany({
          where: {
            role: "CAPTAIN",
            leftAt: null,
            teamId: { in: teamIds },
            player: { userId: session.user.id },
          },
          select: { teamId: true },
        })
      ).map((m) => m.teamId)
    : [];

  const nameOf = (teamId: string) =>
    teamId === match.homeTeamId
      ? (match.homeTeam?.name ?? "Équipe")
      : (match.awayTeam?.name ?? "Équipe");

  const inProgress = match.competition.status === "IN_PROGRESS";
  const toSchedule = inProgress && match.status === "TO_SCHEDULE";
  const scheduled = inProgress && match.status === "SCHEDULED";

  const active = match.proposals;
  const proposerTeamId = active.length > 0 ? active[0].proposedByTeamId : null;
  const responderTeamId =
    proposerTeamId === null
      ? null
      : proposerTeamId === match.homeTeamId
        ? match.awayTeamId
        : match.homeTeamId;
  const chosen = active.find((p) => p.status === "CHOSEN");
  const openSlots = active.filter((p) => p.status === "OPEN");

  const canPropose = toSchedule && active.length === 0 && myTeamIds.length > 0;
  const iAmResponder = responderTeamId !== null && myTeamIds.includes(responderTeamId);
  const iAmProposer = proposerTeamId !== null && myTeamIds.includes(proposerTeamId);

  return (
    <main className="min-h-screen p-8 text-white">
      <Link
        href={`/competitions/${match.competition.id}/calendrier`}
        className="text-sm text-blue-300 underline"
      >
        ← Calendrier · {match.competition.name}
      </Link>

      <AutoRefresh seconds={15} />
      <p className="mt-4 text-sm text-gray-400">{match.round.name}</p>
      <h1 className="mt-1 text-3xl font-bold text-blue-400">
        {match.homeTeam?.name ?? "À définir"}{" "}
        <span className="text-gray-500">vs</span>{" "}
        {match.awayTeam?.name ?? "À définir"}
      </h1>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-blue-500/20 px-3 py-1 text-blue-200">
          {matchStatusLabels[match.status] ?? match.status}
        </span>
        {match.scheduledAt && (
          <span className="rounded-full bg-blue-500/10 px-3 py-1 text-gray-200">
            {formatParis(match.scheduledAt)}
          </span>
        )}
      </div>

      {erreur && (
        <p className="mt-6 max-w-xl rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
          {erreur}
        </p>
      )}

      <h2 className="mt-8 text-xl font-semibold">Programmation</h2>

      {!inProgress && (
        <p className="mt-2 text-gray-400">
          La programmation est disponible quand la compétition est en cours.
        </p>
      )}

      {scheduled && (
        <p className="mt-2 text-gray-300">
          Match programmé le{" "}
          <strong>{match.scheduledAt ? formatParis(match.scheduledAt) : "—"}</strong>{" "}
          (heure de Paris).
        </p>
      )}

      {toSchedule && active.length === 0 && (
        <p className="mt-2 text-gray-400">
          Aucune proposition pour le moment.
          {myTeamIds.length === 0 &&
            " Le capitaine d’une des deux équipes peut proposer des créneaux."}
        </p>
      )}

      {toSchedule && active.length > 0 && proposerTeamId && (
        <div className="mt-3 max-w-xl rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4">
          <p className="text-sm text-gray-300">
            {chosen ? (
              <>
                {nameOf(responderTeamId ?? proposerTeamId)} a choisi un créneau.{" "}
                {nameOf(proposerTeamId)} doit le confirmer.
              </>
            ) : (
              <>
                Créneaux proposés par <strong>{nameOf(proposerTeamId)}</strong>.{" "}
                {nameOf(responderTeamId ?? proposerTeamId)} doit en choisir un.
              </>
            )}
          </p>

          <ul className="mt-3 space-y-2">
            {active.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-md border border-blue-500/20 p-2"
              >
                <span>
                  {formatParis(p.startsAt)}
                  {p.status === "CHOSEN" && (
                    <span className="ml-2 text-xs text-yellow-200">choisi</span>
                  )}
                </span>

                {p.status === "OPEN" && iAmResponder && (
                  <form action={chooseSlot}>
                    <input type="hidden" name="proposalId" value={p.id} />
                    <button type="submit" className={smallBtn}>
                      Choisir ce créneau
                    </button>
                  </form>
                )}

                {p.status === "CHOSEN" && iAmProposer && (
                  <div className="flex gap-2">
                    <form action={confirmSlot}>
                      <input type="hidden" name="proposalId" value={p.id} />
                      <button type="submit" className={primaryBtn}>
                        Confirmer
                      </button>
                    </form>
                    <form action={declineChoice}>
                      <input type="hidden" name="proposalId" value={p.id} />
                      <button type="submit" className={dangerBtn}>
                        Refuser
                      </button>
                    </form>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <div className="mt-3 flex flex-wrap gap-2">
            {openSlots.length > 0 && iAmResponder && (
              <form action={rejectAllSlots}>
                <input type="hidden" name="matchId" value={match.id} />
                <button type="submit" className={dangerBtn}>
                  Refuser tous les créneaux
                </button>
              </form>
            )}
            {iAmProposer && (
              <form action={cancelProposals}>
                <input type="hidden" name="matchId" value={match.id} />
                <button type="submit" className={smallBtn}>
                  Annuler mes propositions
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {canPropose && (
        <form
          action={proposeSlots}
          className="mt-4 max-w-xl space-y-3 rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4"
        >
          <input type="hidden" name="matchId" value={match.id} />
          <p className="text-sm text-gray-300">
            Propose jusqu’à 5 créneaux (heure de Paris). Seuls les champs remplis
            sont envoyés.
          </p>
          {[1, 2, 3, 4, 5].map((n) => (
            <input
              key={n}
              name={`slot${n}`}
              type="datetime-local"
              step={900}
              className={inputClass}
              aria-label={`Créneau ${n}`}
            />
          ))}
          <button type="submit" className={primaryBtn}>
            Envoyer les propositions
          </button>
        </form>
      )}

      <MatchResultSection match={match} isAdmin={isAdmin} myTeamIds={myTeamIds} />
      <MatchEvidenceSection match={match} isAdmin={isAdmin} myTeamIds={myTeamIds} />

      {isAdmin && (toSchedule || scheduled) && (
        <div className="mt-8 max-w-xl rounded-lg border border-yellow-500/30 bg-[color:var(--el-surface)] p-4">
          <h3 className="font-semibold text-yellow-200">Organisateur</h3>
          <form action={setDateByOrganizer} className="mt-3 flex flex-wrap items-center gap-3">
            <input type="hidden" name="matchId" value={match.id} />
            <input
              name="date"
              type="datetime-local"
              step={900}
              required
              className={inputClass + " max-w-xs"}
              aria-label="Date du match"
            />
            <button type="submit" className={smallBtn}>
              Fixer la date
            </button>
          </form>
          {scheduled && (
            <form action={clearDateByOrganizer} className="mt-3">
              <input type="hidden" name="matchId" value={match.id} />
              <button type="submit" className={dangerBtn}>
                Annuler la programmation
              </button>
            </form>
          )}
          <p className="mt-2 text-xs text-gray-400">
            Fixer la date annule les propositions en cours.
          </p>
        </div>
      )}
    </main>
  );
}