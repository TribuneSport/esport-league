import Link from "next/link";
import { prisma } from "@esport/database";
import { requireOrgAdmin } from "@/lib/org";
import { createCompetition } from "../actions";

export const dynamic = "force-dynamic";

export default async function NouvelleCompetitionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { id } = await params;
  const { erreur } = await searchParams;
  await requireOrgAdmin(id);

  const organization = await prisma.organization.findUnique({ where: { id } });
  const modes = await prisma.gameMode.findMany({
    where: { game: { isActive: true } },
    include: { game: true },
    orderBy: [{ game: { name: "asc" } }, { sortOrder: "asc" }],
  });

  const inputClass =
    "w-full rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-white outline-none focus:border-blue-400";
  const labelClass = "mb-1 block text-sm text-gray-300";

  return (
    <main className="min-h-screen p-8 text-white">
      <Link href={`/organisations/${id}`} className="text-sm text-blue-300 underline">
        ← {organization?.name ?? "Organisation"}
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-blue-400">
        Créer une compétition
      </h1>

      <form
        action={createCompetition}
        className="mt-6 max-w-xl space-y-4 rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-6"
      >
        <input type="hidden" name="organizationId" value={id} />

        <div>
          <label className={labelClass}>Nom</label>
          <input name="name" className={inputClass} required minLength={3} maxLength={80} />
        </div>

        <div>
          <label className={labelClass}>Jeu et mode</label>
          <select name="gameModeId" className={inputClass} required defaultValue="">
            <option value="" disabled>
              Choisir…
            </option>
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
            <select name="format" className={inputClass} required defaultValue="LEAGUE">
              <option value="LEAGUE">Championnat</option>
              <option value="LEAGUE_HOME_AWAY">Championnat aller-retour</option>
              <option value="KNOCKOUT">Coupe à élimination directe</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Visibilité</label>
            <select name="visibility" className={inputClass} defaultValue="PUBLIC">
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
            defaultValue={8}
            className={inputClass}
            required
          />
        </div>

        <div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>
                Joueurs max par équipe (facultatif)
              </label>
              <input
                name="maxPlayersPerTeam"
                type="number"
                min={1}
                max={50}
                placeholder="Valeur du mode de jeu"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>
                Dont remplaçants max (facultatif)
              </label>
              <input
                name="maxSubstitutesPerTeam"
                type="number"
                min={0}
                max={49}
                placeholder="Non limité"
                className={inputClass}
              />
            </div>
          </div>
          <p className="mt-1 text-xs text-gray-400">
            Si renseignés, ces nombres remplacent ceux du mode de jeu. Les
            remplaçants sont compris dans le nombre maximal de joueurs de
            l’équipe.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Date de début</label>
            <input name="startsAt" type="date" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Date de fin</label>
            <input name="endsAt" type="date" className={inputClass} />
          </div>
        </div>

        <div>
          <label className={labelClass}>Barème des points</label>
          <div className="grid grid-cols-3 gap-3">
            <input name="pointsWin" type="number" min={0} max={20} defaultValue={3} className={inputClass} aria-label="Victoire" />
            <input name="pointsDraw" type="number" min={0} max={20} defaultValue={1} className={inputClass} aria-label="Nul" />
            <input name="pointsLoss" type="number" min={0} max={20} defaultValue={0} className={inputClass} aria-label="Défaite" />
          </div>
          <p className="mt-1 text-xs text-gray-400">Victoire · Nul · Défaite</p>
        </div>

        <div>
          <label className={labelClass}>Description (facultatif)</label>
          <textarea name="description" rows={3} maxLength={1000} className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>Règlement (facultatif)</label>
          <textarea name="rules" rows={6} maxLength={5000} className={inputClass} />
        </div>

        {erreur && <p className="text-sm text-red-400">{erreur}</p>}

        <button
          type="submit"
          className="rounded-md bg-blue-500 px-4 py-2 font-semibold hover:bg-blue-400"
        >
          Créer la compétition
        </button>
      </form>
    </main>
  );
}