import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@esport/database";
import { requireOrgAdmin } from "@/lib/org";
import { updateCompetition } from "./actions";

export const dynamic = "force-dynamic";

const pad = (n: number) => String(n).padStart(2, "0");
const toInputDate = (d: Date | null) =>
  d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : "";

export default async function ModifierCompetitionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { id } = await params;
  const { erreur } = await searchParams;

  const competition = await prisma.competition.findUnique({ where: { id } });
  if (!competition) notFound();

  await requireOrgAdmin(competition.organizationId);

  const modes = await prisma.gameMode.findMany({
    where: { game: { isActive: true } },
    include: { game: true },
    orderBy: [{ game: { name: "asc" } }, { sortOrder: "asc" }],
  });

  const canEditStructure = [
    "DRAFT",
    "REGISTRATION_OPEN",
    "REGISTRATION_CLOSED",
  ].includes(competition.status);
  const canEditMode = competition.status === "DRAFT";

  const inputClass =
    "w-full rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-white outline-none focus:border-blue-400 disabled:cursor-not-allowed disabled:opacity-50";
  const labelClass = "mb-1 block text-sm text-gray-300";

  return (
    <main className="min-h-screen p-8 text-white">
      <Link
        href={`/competitions/${competition.id}`}
        className="text-sm text-blue-300 underline"
      >
        ← {competition.name}
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-blue-400">
        Modifier la compétition
      </h1>

      {!canEditStructure && (
        <p className="mt-4 max-w-xl rounded-md border border-yellow-500/40 bg-yellow-500/10 p-3 text-sm text-yellow-200">
          La compétition est lancée : seuls le nom, la description, le
          règlement, la visibilité et les dates sont modifiables.
        </p>
      )}
      {canEditStructure && !canEditMode && (
        <p className="mt-4 max-w-xl rounded-md border border-yellow-500/40 bg-yellow-500/10 p-3 text-sm text-yellow-200">
          Le jeu et le mode ne sont modifiables qu’en brouillon, avant
          l’ouverture des inscriptions.
        </p>
      )}

      <form
        action={updateCompetition}
        className="mt-6 max-w-xl space-y-4 rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-6"
      >
        <input type="hidden" name="competitionId" value={competition.id} />

        <div>
          <label className={labelClass}>Nom</label>
          <input
            name="name"
            defaultValue={competition.name}
            className={inputClass}
            required
            minLength={3}
            maxLength={80}
          />
        </div>

        <div>
          <label className={labelClass}>Jeu et mode</label>
          <select
            name="gameModeId"
            defaultValue={competition.gameModeId}
            className={inputClass}
            disabled={!canEditMode}
          >
            {modes.map((m) => (
              <option key={m.id} value={m.id}>
                {m.game.name} — {m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Format</label>
            <select
              name="format"
              defaultValue={competition.format}
              className={inputClass}
              disabled={!canEditStructure}
            >
              <option value="LEAGUE">Championnat</option>
              <option value="LEAGUE_HOME_AWAY">Championnat aller-retour</option>
              <option value="KNOCKOUT">Coupe à élimination directe</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Visibilité</label>
            <select
              name="visibility"
              defaultValue={competition.visibility}
              className={inputClass}
            >
              <option value="PUBLIC">Publique</option>
              <option value="PRIVATE">Privée (sur invitation)</option>
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass}>Nombre maximal d’équipes</label>
          <input
            name="maxTeams"
            type="number"
            min={2}
            max={64}
            defaultValue={competition.maxTeams}
            className={inputClass}
            disabled={!canEditStructure}
          />
        </div>

        <div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Joueurs max par équipe (facultatif)</label>
              <input
                name="maxPlayersPerTeam"
                type="number"
                min={1}
                max={50}
                defaultValue={competition.maxPlayersPerTeam ?? ""}
                placeholder="Valeur du mode de jeu"
                className={inputClass}
                disabled={!canEditStructure}
              />
            </div>
            <div>
              <label className={labelClass}>Dont remplaçants max (facultatif)</label>
              <input
                name="maxSubstitutesPerTeam"
                type="number"
                min={0}
                max={49}
                defaultValue={competition.maxSubstitutesPerTeam ?? ""}
                placeholder="Non limité"
                className={inputClass}
                disabled={!canEditStructure}
              />
            </div>
          </div>
          <p className="mt-1 text-xs text-gray-400">
            Si renseignés, ces nombres remplacent ceux du mode de jeu. Les
            remplaçants sont compris dans le nombre maximal de joueurs.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Date de début</label>
            <input
              name="startsAt"
              type="date"
              defaultValue={toInputDate(competition.startsAt)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Date de fin</label>
            <input
              name="endsAt"
              type="date"
              defaultValue={toInputDate(competition.endsAt)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Barème des points</label>
          <div className="grid grid-cols-3 gap-3">
            <input name="pointsWin" type="number" min={0} max={20} defaultValue={competition.pointsWin} className={inputClass} aria-label="Victoire" disabled={!canEditStructure} />
            <input name="pointsDraw" type="number" min={0} max={20} defaultValue={competition.pointsDraw} className={inputClass} aria-label="Nul" disabled={!canEditStructure} />
            <input name="pointsLoss" type="number" min={0} max={20} defaultValue={competition.pointsLoss} className={inputClass} aria-label="Défaite" disabled={!canEditStructure} />
          </div>
          <p className="mt-1 text-xs text-gray-400">Victoire · Nul · Défaite</p>
        </div>

        <div>
          <label className={labelClass}>Description (facultatif)</label>
          <textarea
            name="description"
            rows={3}
            maxLength={1000}
            defaultValue={competition.description ?? ""}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Règlement (facultatif)</label>
          <textarea
            name="rules"
            rows={6}
            maxLength={5000}
            defaultValue={competition.rules ?? ""}
            className={inputClass}
          />
        </div>

        {erreur && <p className="text-sm text-red-400">{erreur}</p>}

        <div className="flex gap-3">
          <button
            type="submit"
            className="rounded-md bg-blue-500 px-4 py-2 font-semibold hover:bg-blue-400"
          >
            Enregistrer
          </button>
          <Link
            href={`/competitions/${competition.id}`}
            className="rounded-md border border-blue-500/40 px-4 py-2 text-blue-200 hover:bg-blue-500/10"
          >
            Annuler
          </Link>
        </div>
      </form>
    </main>
  );
}