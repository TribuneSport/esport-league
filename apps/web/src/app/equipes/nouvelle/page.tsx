import Link from "next/link";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";
import { createTeam } from "../actions";

export const dynamic = "force-dynamic";

export default async function NouvelleEquipePage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  await requireUser();
  const { erreur } = await searchParams;

  const modes = await prisma.gameMode.findMany({
    where: { game: { isActive: true } },
    include: { game: true },
    orderBy: [{ game: { name: "asc" } }, { sortOrder: "asc" }],
  });

  const inputClass =
    "w-full rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-white outline-none focus:border-blue-400";

  return (
    <main className="min-h-screen p-8 text-white">
      <Link href="/equipes" className="text-sm text-blue-300 underline">
        ← Équipes
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-blue-400">
        Créer une équipe
      </h1>

      <form
        action={createTeam}
        className="mt-6 max-w-md space-y-4 rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-6"
      >
        <div>
          <label className="mb-1 block text-sm text-gray-300">
            Jeu et mode
          </label>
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
        <div>
          <label className="mb-1 block text-sm text-gray-300">
            Nom de l’équipe
          </label>
          <input name="name" className={inputClass} required minLength={2} maxLength={40} />
        </div>
        <div>
          <label className="mb-1 block text-sm text-gray-300">
            Description (facultatif)
          </label>
          <textarea name="description" className={inputClass} rows={3} maxLength={500} />
        </div>
        {erreur && <p className="text-sm text-red-400">{erreur}</p>}
        <button
          type="submit"
          className="rounded-md bg-blue-500 px-4 py-2 font-semibold hover:bg-blue-400"
        >
          Créer l’équipe
        </button>
      </form>
    </main>
  );
}