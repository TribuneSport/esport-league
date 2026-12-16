import { prisma } from "@esport/database";
import { formatParis } from "@/lib/datetime";
import { getValidationRules } from "@/lib/match-form";
import { ScoreForm } from "@/components/score-form";
import { resolveMatch, submitReport } from "@/app/matchs/[id]/result-actions";

type TeamLite = { id: string; name: string };

type MatchLite = {
  id: string;
  status: string;
  scheduledAt: Date | null;
  homeTeam: TeamLite | null;
  awayTeam: TeamLite | null;
  homeScore: number | null;
  awayScore: number | null;
  resultSource: string | null;
  competition: { gameId: string; status: string };
};

const REPORTABLE: string[] = [
  "SCHEDULED",
  "AWAITING_RESULT",
  "DISPUTED",
  "VERIFICATION_NEEDED",
];

const decisionLabels: Record<string, string> = {
  AUTO_VALIDATED: "Résultat validé automatiquement (déclarations concordantes)",
  DISPUTE_DETECTED: "Litige détecté (scores différents)",
  VERIFICATION_REQUESTED: "Vérification nécessaire (statistiques différentes)",
  ADMIN_RESOLVED: "Décision de l’organisateur",
  EVIDENCE_REMOVED: "Pièce retirée par l’organisateur",
};

async function roster(teamId: string, includeFormer: boolean) {
  const members = await prisma.teamMember.findMany({
    where: { teamId, ...(includeFormer ? {} : { leftAt: null }) },
    include: { player: true },
  });
  const map = new Map<string, string>();
  for (const m of members) map.set(m.playerId, m.player.nickname);
  return [...map].map(([id, name]) => ({ id, name }));
}

type GoalLike = { side: string; playerId: string | null; minute: number | null };

function toInitial(goals: GoalLike[], side: string) {
  return goals
    .filter((g) => g.side === side)
    .map((g) => ({
      playerId: g.playerId ?? "",
      minute: g.minute === null ? "" : String(g.minute),
    }));
}

export async function MatchResultSection({
  match,
  isAdmin,
  myTeamIds,
}: {
  match: MatchLite;
  isAdmin: boolean;
  myTeamIds: string[];
}) {
  const home = match.homeTeam;
  const away = match.awayTeam;
  if (!home || !away) return null;

  const rules = await getValidationRules(match.competition.gameId);

  const reports = await prisma.matchReport.findMany({
    where: { matchId: match.id },
    include: { goals: { include: { player: true } } },
  });
  const officialGoals =
    match.status === "VALIDATED"
      ? await prisma.matchGoal.findMany({
          where: { matchId: match.id },
          include: { player: true },
          orderBy: { minute: "asc" },
        })
      : [];
  const decisions = isAdmin
    ? await prisma.matchDecision.findMany({
        where: { matchId: match.id },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const inProgress = match.competition.status === "IN_PROGRESS";
  const dateReached =
    match.status !== "SCHEDULED" ||
    (match.scheduledAt !== null && match.scheduledAt.getTime() <= Date.now());
  const canDeclare = inProgress && REPORTABLE.includes(match.status) && dateReached;
  const declaringTeams = canDeclare
    ? [home, away].filter((t) => myTeamIds.includes(t.id))
    : [];
  const disputed = ["DISPUTED", "VERIFICATION_NEEDED"].includes(match.status);
  const showBothReports = isAdmin || (disputed && myTeamIds.length > 0);
  const canResolve =
    isAdmin &&
    inProgress &&
    !["CANCELLED", "FORFEIT", "TO_SCHEDULE"].includes(match.status);

  const activeRosters =
    declaringTeams.length > 0 && rules.requireScorers
      ? await Promise.all([roster(home.id, false), roster(away.id, false)])
      : [[], []];
  const allRosters =
    canResolve && rules.requireScorers
      ? await Promise.all([roster(home.id, true), roster(away.id, true)])
      : [[], []];

  const goalText = (g: { side: string; minute: number | null; player: { nickname: string } | null }) =>
    `${g.side === "HOME" ? home.name : away.name} — ${g.player?.nickname ?? "buteur inconnu"}${
      g.minute !== null ? ` ${g.minute}’` : ""
    }`;

  const showSection =
    match.status === "VALIDATED" ||
    declaringTeams.length > 0 ||
    showBothReports ||
    canResolve ||
    (inProgress && REPORTABLE.includes(match.status));
  if (!showSection) return null;

  const sourceReport = reports.find((r) => r.teamId === home.id) ?? reports[0];
  const resolveInitial =
    match.status === "VALIDATED" && match.homeScore !== null && match.awayScore !== null
      ? {
          home: match.homeScore,
          away: match.awayScore,
          goals: officialGoals as GoalLike[],
        }
      : sourceReport
        ? {
            home: sourceReport.homeScore,
            away: sourceReport.awayScore,
            goals: sourceReport.goals as GoalLike[],
          }
        : { home: 0, away: 0, goals: [] as GoalLike[] };

  return (
    <section id="resultat">
      <h2 className="mt-8 text-xl font-semibold">Résultat</h2>

      {match.status === "VALIDATED" && match.homeScore !== null && match.awayScore !== null && (
        <div className="mt-3 max-w-xl rounded-lg border border-green-500/30 bg-[color:var(--el-surface)] p-4">
          <p className="text-2xl font-bold">
            {home.name} {match.homeScore} - {match.awayScore} {away.name}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {match.resultSource === "ADMIN"
              ? "Résultat fixé par décision de l’organisateur."
              : "Résultat validé : les deux équipes ont déclaré la même chose."}
          </p>
          {officialGoals.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-gray-200">
              {officialGoals.map((g) => (
                <li key={g.id}>{goalText(g)}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!canDeclare && !canResolve && match.status === "SCHEDULED" && inProgress && !dateReached && (
        <p className="mt-2 text-gray-400">
          Les équipes pourront déclarer le résultat après l’heure du match.
        </p>
      )}

      {match.status === "AWAITING_RESULT" && (
        <p className="mt-2 text-sm text-yellow-200">
          Une seule équipe a déclaré le résultat : on attend la déclaration de
          l’autre équipe.
        </p>
      )}
      {match.status === "DISPUTED" && (
        <p className="mt-2 text-sm text-red-300">
          Litige : les deux équipes ont déclaré des scores différents. Chaque
          capitaine peut corriger sa déclaration, sinon l’organisateur tranchera.
        </p>
      )}
      {match.status === "VERIFICATION_NEEDED" && (
        <p className="mt-2 text-sm text-orange-300">
          Vérification nécessaire : le score est identique mais les buteurs ou
          les minutes diffèrent. Chaque capitaine peut corriger sa déclaration,
          sinon l’organisateur tranchera.
        </p>
      )}

      {declaringTeams.map((team) => {
        const mine = reports.find((r) => r.teamId === team.id);
        const opponentReported = reports.some((r) => r.teamId !== team.id);
        return (
          <div
            key={team.id}
            className="mt-4 max-w-xl rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4"
          >
            <h3 className="font-semibold text-blue-200">
              Déclaration de {team.name}
            </h3>
            <p className="mt-1 text-xs text-gray-400">
              {mine
                ? `Déclaration envoyée : ${mine.homeScore} - ${mine.awayScore} (tu peux la corriger).`
                : "Pas encore de déclaration pour cette équipe."}{" "}
              {opponentReported
                ? "L’autre équipe a déjà déclaré."
                : "L’autre équipe n’a pas encore déclaré."}
            </p>
            <div className="mt-3">
              <ScoreForm
                action={submitReport}
                hidden={{ matchId: match.id, teamId: team.id }}
                home={{ name: home.name, players: activeRosters[0] }}
                away={{ name: away.name, players: activeRosters[1] }}
                requireScorers={rules.requireScorers}
                requireMinutes={rules.requireScorerMinutes}
                initialHomeScore={mine?.homeScore ?? 0}
                initialAwayScore={mine?.awayScore ?? 0}
                initialHomeGoals={toInitial(mine?.goals ?? [], "HOME")}
                initialAwayGoals={toInitial(mine?.goals ?? [], "AWAY")}
                submitLabel={mine ? "Mettre à jour ma déclaration" : "Envoyer ma déclaration"}
              />
            </div>
          </div>
        );
      })}

      {showBothReports && reports.length > 0 && match.status !== "VALIDATED" && (
        <div className="mt-4 max-w-xl rounded-lg border border-yellow-500/30 bg-[color:var(--el-surface)] p-4">
          <h3 className="font-semibold text-yellow-200">Déclarations reçues</h3>
          <ul className="mt-2 space-y-3 text-sm">
            {reports.map((r) => (
              <li key={r.id}>
                <p className="font-semibold">
                  {r.teamId === home.id ? home.name : away.name} : {home.name} {r.homeScore} - {r.awayScore} {away.name}
                </p>
                {r.goals.length > 0 && (
                  <ul className="mt-1 text-gray-300">
                    {r.goals.map((g) => (
                      <li key={g.id}>{goalText(g)}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {canResolve && (
        <div className="mt-4 max-w-xl rounded-lg border border-yellow-500/30 bg-[color:var(--el-surface)] p-4">
          <h3 className="font-semibold text-yellow-200">
            {match.status === "VALIDATED"
              ? "Organisateur : corriger le résultat"
              : "Organisateur : trancher et valider le résultat"}
          </h3>
          <div className="mt-3">
            <ScoreForm
              action={resolveMatch}
              hidden={{ matchId: match.id }}
              home={{ name: home.name, players: allRosters[0] }}
              away={{ name: away.name, players: allRosters[1] }}
              requireScorers={rules.requireScorers}
              requireMinutes={rules.requireScorerMinutes}
              initialHomeScore={resolveInitial.home}
              initialAwayScore={resolveInitial.away}
              initialHomeGoals={toInitial(resolveInitial.goals, "HOME")}
              initialAwayGoals={toInitial(resolveInitial.goals, "AWAY")}
              withJustification
              submitLabel="Valider ce résultat"
            />
          </div>
        </div>
      )}

      {isAdmin && decisions.length > 0 && (
        <div className="mt-4 max-w-xl rounded-lg border border-blue-500/20 bg-[color:var(--el-surface-2)] p-4">
          <h3 className="font-semibold text-gray-300">Historique des décisions</h3>
          <ul className="mt-2 space-y-2 text-sm text-gray-400">
            {decisions.map((d) => (
              <li key={d.id}>
                <span className="text-gray-300">
                  {formatParis(d.createdAt)} — {decisionLabels[d.action] ?? d.action}
                </span>
                {d.justification && <p>« {d.justification} »</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}