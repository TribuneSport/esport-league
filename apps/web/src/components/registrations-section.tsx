import Link from "next/link";
import { prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { effectiveTeamLimits } from "@/lib/limits";
import {
  requestRegistration,
  respondToRegistration,
  withdrawRegistration,
} from "@/app/competitions/[id]/inscriptions/actions";

type CompetitionLite = {
  id: string;
  status: string;
  visibility: string;
  maxTeams: number;
  maxPlayersPerTeam: number | null;
  maxSubstitutesPerTeam: number | null;
  gameModeId: string;
  gameMode: { minTeamSize: number; maxTeamSize: number };
};

const registrationLabels: Record<string, string> = {
  PENDING: "En attente de validation",
  ACCEPTED: "Acceptée",
  REFUSED: "Refusée",
  WAITLISTED: "Liste d’attente",
  WITHDRAWN: "Retirée",
};

const smallBtn =
  "rounded-md border border-blue-500/40 px-2 py-1 text-xs text-blue-200 hover:bg-blue-500/10";
const dangerBtn =
  "rounded-md border border-red-500/40 px-2 py-1 text-xs text-red-300 hover:bg-red-500/10";
const inputClass =
  "w-full rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-white outline-none focus:border-blue-400";

export async function RegistrationsSection({
  competition,
  isAdmin,
}: {
  competition: CompetitionLite;
  isAdmin: boolean;
}) {
  const session = await getSession();

  const registrations = await prisma.competitionRegistration.findMany({
    where: { competitionId: competition.id },
    include: {
      team: {
        include: { members: { where: { leftAt: null }, select: { role: true } } },
      },
    },
    orderBy: { requestedAt: "asc" },
  });

  const accepted = registrations.filter((r) => r.status === "ACCEPTED");
  const pending = registrations.filter((r) => r.status === "PENDING");
  const waitlist = registrations.filter((r) => r.status === "WAITLISTED");

  const limits = effectiveTeamLimits(competition.gameMode, competition);
  const registrationsOpen = competition.status === "REGISTRATION_OPEN";
  const canDecide =
    isAdmin &&
    (competition.status === "REGISTRATION_OPEN" ||
      competition.status === "REGISTRATION_CLOSED");
  const canWithdraw =
    competition.status === "REGISTRATION_OPEN" ||
    competition.status === "REGISTRATION_CLOSED";

  const myTeams = session
    ? await prisma.team.findMany({
        where: {
          gameModeId: competition.gameModeId,
          members: {
            some: {
              role: "CAPTAIN",
              leftAt: null,
              player: { userId: session.user.id },
            },
          },
        },
        include: { members: { where: { leftAt: null }, select: { role: true } } },
        orderBy: { name: "asc" },
      })
    : [];

  const regByTeam = new Map(registrations.map((r) => [r.teamId, r]));
  const myRegistrations = myTeams
    .map((team) => ({ team, registration: regByTeam.get(team.id) }))
    .filter((x) => x.registration && x.registration.status !== "WITHDRAWN");
  const eligibleTeams = myTeams.filter((t) => {
    const r = regByTeam.get(t.id);
    return !r || r.status === "WITHDRAWN";
  });

  const limitsText =
    `${limits.minTotal} à ${limits.maxTotal} joueurs par équipe` +
    (limits.maxSubstitutes !== null
      ? `, dont ${limits.maxSubstitutes} remplaçant(s) maximum`
      : "");

  return (
    <section>
      <h2 className="mt-8 text-xl font-semibold">
        Équipes inscrites ({accepted.length} / {competition.maxTeams})
      </h2>
      <p className="mt-1 text-sm text-gray-400">Effectif exigé : {limitsText}.</p>

      <ul className="mt-3 max-w-xl space-y-2">
        {accepted.length === 0 && (
          <li className="text-gray-400">Aucune équipe acceptée pour le moment.</li>
        )}
        {accepted.map((r) => (
          <li
            key={r.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-3"
          >
            <Link href={`/equipes/${r.teamId}`} className="font-semibold hover:underline">
              {r.team.name}
            </Link>
            {canDecide && (
              <form action={respondToRegistration}>
                <input type="hidden" name="registrationId" value={r.id} />
                <button type="submit" name="decision" value="REFUSE" className={dangerBtn}>
                  Retirer
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>

      {isAdmin && (pending.length > 0 || waitlist.length > 0) && (
        <>
          <h3 className="mt-6 text-lg font-semibold">Demandes à traiter</h3>
          <ul className="mt-3 max-w-xl space-y-2">
            {[...pending, ...waitlist].map((r, index) => (
              <li
                key={r.id}
                className="rounded-lg border border-yellow-500/30 bg-[color:var(--el-surface)] p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Link href={`/equipes/${r.teamId}`} className="font-semibold hover:underline">
                      {r.team.name}
                    </Link>
                    <p className="text-xs text-gray-400">
                      {registrationLabels[r.status]} · {r.team.members.length} joueur(s)
                    </p>
                  </div>
                  {canDecide && (
                    <form action={respondToRegistration} className="flex gap-2">
                      <input type="hidden" name="registrationId" value={r.id} />
                      <button type="submit" name="decision" value="ACCEPT" className={smallBtn}>
                        Accepter
                      </button>
                      <button type="submit" name="decision" value="REFUSE" className={dangerBtn}>
                        Refuser
                      </button>
                    </form>
                  )}
                </div>
                {r.message && (
                  <p className="mt-2 text-sm text-gray-300">« {r.message} »</p>
                )}
                <span className="hidden">{index}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {!isAdmin && waitlist.length > 0 && (
        <p className="mt-3 text-sm text-gray-400">
          Liste d’attente : {waitlist.length} équipe(s).
        </p>
      )}

      <h3 className="mt-6 text-lg font-semibold">Inscrire mon équipe</h3>

      {!session && (
        <p className="mt-2 text-gray-400">
          <Link href="/connexion" className="text-blue-300 underline">
            Connecte-toi
          </Link>{" "}
          pour inscrire une équipe.
        </p>
      )}

      {session && competition.visibility !== "PUBLIC" && (
        <p className="mt-2 text-gray-400">
          Compétition privée : l’inscription se fait sur invitation.
        </p>
      )}

      {session && competition.visibility === "PUBLIC" && (
        <>
          {myRegistrations.length > 0 && (
            <ul className="mt-3 max-w-xl space-y-2">
              {myRegistrations.map(({ team, registration }) => (
                <li
                  key={team.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-3"
                >
                  <div>
                    <p className="font-semibold">{team.name}</p>
                    <p className="text-xs text-blue-200">
                      {registrationLabels[registration!.status]}
                    </p>
                  </div>
                  {canWithdraw &&
                    ["PENDING", "WAITLISTED", "ACCEPTED"].includes(
                      registration!.status,
                    ) && (
                      <form action={withdrawRegistration}>
                        <input type="hidden" name="registrationId" value={registration!.id} />
                        <button type="submit" className={dangerBtn}>
                          Retirer mon équipe
                        </button>
                      </form>
                    )}
                </li>
              ))}
            </ul>
          )}

          {!registrationsOpen && (
            <p className="mt-3 text-gray-400">
              Les inscriptions ne sont pas ouvertes.
            </p>
          )}

          {registrationsOpen && eligibleTeams.length > 0 && (
            <form
              action={requestRegistration}
              className="mt-3 max-w-xl space-y-3 rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4"
            >
              <input type="hidden" name="competitionId" value={competition.id} />
              <div>
                <label className="mb-1 block text-sm text-gray-300">Équipe</label>
                <select name="teamId" className={inputClass} required defaultValue="">
                  <option value="" disabled>
                    Choisir…
                  </option>
                  {eligibleTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.members.length} joueur(s))
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm text-gray-300">
                  Message à l’organisateur (facultatif)
                </label>
                <textarea name="message" rows={2} maxLength={500} className={inputClass} />
              </div>
              <button
                type="submit"
                className="rounded-md bg-blue-500 px-4 py-2 font-semibold hover:bg-blue-400"
              >
                Envoyer la demande
              </button>
            </form>
          )}

          {registrationsOpen &&
            eligibleTeams.length === 0 &&
            myRegistrations.length === 0 && (
              <p className="mt-3 text-gray-400">
                Tu n’es capitaine d’aucune équipe de ce jeu et de ce mode.{" "}
                <Link href="/equipes/nouvelle" className="text-blue-300 underline">
                  Créer une équipe
                </Link>
              </p>
            )}
        </>
      )}
    </section>
  );
}