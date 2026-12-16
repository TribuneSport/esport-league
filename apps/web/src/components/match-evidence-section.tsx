import { prisma } from "@esport/database";
import { formatParis } from "@/lib/datetime";
import {
  addEvidence,
  removeEvidence,
} from "@/app/matchs/[id]/evidence-actions";

type TeamLite = { id: string; name: string };

type MatchLite = {
  id: string;
  status: string;
  scheduledAt: Date | null;
  homeTeam: TeamLite | null;
  awayTeam: TeamLite | null;
  competition: { status: string };
};

const typeLabels: Record<string, string> = {
  VIDEO: "Vidéo",
  SCREENSHOT: "Capture d’écran",
  OTHER: "Autre pièce",
};

const LOCKED: string[] = ["VALIDATED", "DISPUTED", "VERIFICATION_NEEDED"];
const MAX_PER_TEAM = 5;

const inputClass =
  "w-full rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-white outline-none focus:border-blue-400";
const dangerBtn =
  "rounded-md border border-red-500/40 px-2 py-1 text-xs text-red-300 hover:bg-red-500/10";

function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname === "/" ? "" : u.pathname;
    const text = u.hostname.replace(/^www\./, "") + path;
    return text.length > 60 ? text.slice(0, 57) + "…" : text;
  } catch {
    return url;
  }
}

export async function MatchEvidenceSection({
  match,
  isAdmin,
  myTeamIds,
}: {
  match: MatchLite;
  isAdmin: boolean;
  myTeamIds: string[];
}) {
  const evidence = await prisma.matchEvidence.findMany({
    where: { matchId: match.id },
    include: { team: { select: { name: true } } },
    orderBy: { createdAt: "asc" },
  });

  const involved = myTeamIds.length > 0;
  const visible = evidence.filter((e) => {
    if (isAdmin) return true;
    if (e.removedAt) return false;
    if (involved) return true;
    return match.status === "VALIDATED" && e.type === "VIDEO";
  });

  const dateReached =
    match.status !== "SCHEDULED" ||
    (match.scheduledAt !== null && match.scheduledAt.getTime() <= Date.now());
  const canAdd =
    match.competition.status === "IN_PROGRESS" &&
    !["TO_SCHEDULE", "CANCELLED"].includes(match.status) &&
    dateReached;
  const addingTeams = canAdd
    ? [match.homeTeam, match.awayTeam].filter(
        (t): t is TeamLite => t !== null && myTeamIds.includes(t.id),
      )
    : [];

  if (visible.length === 0 && addingTeams.length === 0) return null;

  return (
    <section id="preuves">
      <h2 className="mt-8 text-xl font-semibold">Preuves et vidéos</h2>

      {visible.length === 0 && (
        <p className="mt-2 text-gray-400">Aucune pièce déposée pour le moment.</p>
      )}

      <ul className="mt-3 max-w-xl space-y-2">
        {visible.map((e) => {
          const captainCanRemove =
            myTeamIds.includes(e.teamId) && !e.removedAt && !LOCKED.includes(match.status);
          const canRemove = (isAdmin && !e.removedAt) || captainCanRemove;
          return (
            <li
              key={e.id}
              className={`rounded-lg border p-3 ${
                e.removedAt
                  ? "border-gray-600/40 bg-[color:var(--el-surface-2)] text-gray-500"
                  : "border-blue-500/30 bg-[color:var(--el-surface)]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-gray-400">
                    <span className="rounded bg-blue-500/20 px-2 py-0.5 text-blue-200">
                      {typeLabels[e.type] ?? e.type}
                    </span>{" "}
                    {e.team.name} · {formatParis(e.createdAt)}
                    {e.removedAt ? " · retirée" : ""}
                  </p>
                  <a
                    href={e.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="mt-1 block truncate text-sm text-blue-300 underline"
                  >
                    {shortUrl(e.url)}
                  </a>
                  {e.note && <p className="mt-1 text-sm text-gray-300">{e.note}</p>}
                </div>
                {canRemove && (
                  <form action={removeEvidence}>
                    <input type="hidden" name="evidenceId" value={e.id} />
                    <button type="submit" className={dangerBtn}>
                      Retirer
                    </button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {addingTeams.map((team) => {
        const used = evidence.filter((e) => e.teamId === team.id && !e.removedAt).length;
        return (
          <form
            key={team.id}
            action={addEvidence}
            className="mt-4 max-w-xl space-y-3 rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4"
          >
            <input type="hidden" name="matchId" value={match.id} />
            <input type="hidden" name="teamId" value={team.id} />
            <h3 className="font-semibold text-blue-200">
              Ajouter une preuve pour {team.name} ({used} / {MAX_PER_TEAM})
            </h3>
            {used >= MAX_PER_TEAM ? (
              <p className="text-sm text-gray-400">Limite atteinte pour cette équipe.</p>
            ) : (
              <>
                <select name="type" className={inputClass} defaultValue="VIDEO">
                  <option value="VIDEO">Vidéo (Twitch ou YouTube)</option>
                  <option value="SCREENSHOT">Capture d’écran (lien https)</option>
                  <option value="OTHER">Autre pièce (lien https)</option>
                </select>
                <input
                  name="url"
                  type="url"
                  required
                  maxLength={300}
                  placeholder="https://..."
                  className={inputClass}
                />
                <input
                  name="note"
                  maxLength={200}
                  placeholder="Note (facultatif) : par exemple « but à 1:23:40 »"
                  className={inputClass}
                />
                <p className="text-xs text-gray-400">
                  Les liens Twitch et YouTube seront visibles publiquement une
                  fois le match validé. Les autres pièces restent réservées aux
                  équipes et à l’organisateur.
                </p>
                <button
                  type="submit"
                  className="rounded-md bg-blue-500 px-4 py-2 font-semibold hover:bg-blue-400"
                >
                  Ajouter
                </button>
              </>
            )}
          </form>
        );
      })}
    </section>
  );
}