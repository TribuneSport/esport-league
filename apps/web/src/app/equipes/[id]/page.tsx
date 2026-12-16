import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { Avatar } from "@/components/avatar";
import { TeamThemeForm } from "@/components/team-theme-form";
import { addPlayer, makeCaptain, removeMember } from "./actions";

export const dynamic = "force-dynamic";

const roleLabels: Record<string, string> = {
  CAPTAIN: "Capitaine",
  MANAGER: "Responsable",
  PLAYER: "Joueur",
  SUBSTITUTE: "Remplaçant",
};

const fmt = (d: Date) => d.toLocaleDateString("fr-FR");

export default async function EquipePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { id } = await params;
  const { erreur } = await searchParams;
  const session = await getSession();

  const team = await prisma.team.findUnique({
    where: { id },
    include: {
      game: true,
      gameMode: true,
      members: {
        include: { player: true },
        orderBy: { joinedAt: "asc" },
      },
    },
  });

  if (!team) notFound();

  const active = team.members.filter((m) => m.leftAt === null);
  const former = team.members
    .filter((m) => m.leftAt !== null)
    .sort((a, b) => b.leftAt!.getTime() - a.leftAt!.getTime());

  const max = team.gameMode.maxTeamSize;
  const isCaptain = Boolean(
    session &&
      active.some(
        (m) => m.role === "CAPTAIN" && m.player.userId === session.user.id,
      ),
  );

  const sizeText =
    team.gameMode.minTeamSize === max
      ? `${max} joueur(s)`
      : `${team.gameMode.minTeamSize} à ${max} joueurs`;

  const inputClass =
    "w-full rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-white outline-none focus:border-blue-400";
  const smallBtn =
    "rounded-md border border-blue-500/40 px-2 py-1 text-xs text-blue-200 hover:bg-blue-500/10";

  return (
    <main className="min-h-screen p-8 text-white">
      <Link href="/equipes" className="text-sm text-blue-300 underline">
        ← Équipes
      </Link>
      <div className="mt-4 flex items-center gap-4"><Avatar name={team.name} size={56} color={team.themeColor} /><h1 className="text-3xl font-bold" style={{ color: team.themeColor ?? "#60a5fa" }}>{team.name}</h1></div>
      <p className="mt-1 text-blue-200">
        <Link href={`/jeux/${team.game.slug}`} className="hover:underline">
          {team.game.name}
        </Link>{" "}
        · {team.gameMode.name}
      </p>
      <p className="text-sm text-gray-400">Effectif attendu : {sizeText}</p>
      {team.description && (
        <p className="mt-3 max-w-xl text-gray-300">{team.description}</p>
      )}

      {isCaptain && <TeamThemeForm teamId={team.id} current={team.themeColor} />}

      {erreur && (
        <p className="mt-6 max-w-xl rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
          {erreur}
        </p>
      )}

      <h2 className="mt-8 text-xl font-semibold">
        Membres ({active.length} / {max})
      </h2>
      <ul className="mt-3 max-w-xl space-y-2">
        {active.map((m) => (
          <li
            key={m.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-3"
          >
            <div>
              <p className="font-semibold">{m.player.nickname}</p>
              {m.player.inGameId && (
                <p className="text-sm text-gray-400">
                  ID de jeu : {m.player.inGameId}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-blue-200">
                {roleLabels[m.role] ?? m.role}
              </span>
              {isCaptain && m.role !== "CAPTAIN" && (
                <>
                  {m.player.userId && (
                    <form action={makeCaptain}>
                      <input type="hidden" name="teamId" value={team.id} />
                      <input type="hidden" name="memberId" value={m.id} />
                      <button type="submit" className={smallBtn}>
                        Nommer capitaine
                      </button>
                    </form>
                  )}
                  <form action={removeMember}>
                    <input type="hidden" name="teamId" value={team.id} />
                    <input type="hidden" name="memberId" value={m.id} />
                    <button type="submit" className={smallBtn}>
                      Retirer
                    </button>
                  </form>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      {isCaptain && (
        <div className="mt-8 max-w-xl rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-6">
          <h2 className="text-xl font-semibold">Ajouter un joueur</h2>
          {active.length >= max ? (
            <p className="mt-3 text-sm text-gray-400">
              L’effectif maximum de ce mode est atteint ({max}).
            </p>
          ) : (
            <form action={addPlayer} className="mt-4 space-y-4">
              <input type="hidden" name="teamId" value={team.id} />
              <div>
                <label className="mb-1 block text-sm text-gray-300">
                  Pseudo
                </label>
                <input
                  name="nickname"
                  className={inputClass}
                  required
                  minLength={2}
                  maxLength={30}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-gray-300">
                  Identifiant de jeu (facultatif)
                </label>
                <input name="inGameId" className={inputClass} maxLength={50} />
              </div>
              <div>
                <label className="mb-1 block text-sm text-gray-300">
                  Rôle
                </label>
                <select name="role" className={inputClass} defaultValue="PLAYER">
                  <option value="PLAYER">Joueur</option>
                  <option value="SUBSTITUTE">Remplaçant</option>
                </select>
              </div>
              <button
                type="submit"
                className="rounded-md bg-blue-500 px-4 py-2 font-semibold hover:bg-blue-400"
              >
                Ajouter
              </button>
            </form>
          )}
        </div>
      )}

      {former.length > 0 && (
        <>
          <h2 className="mt-8 text-xl font-semibold">Anciens membres</h2>
          <ul className="mt-3 max-w-xl space-y-2">
            {former.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between rounded-lg border border-blue-500/20 bg-[color:var(--el-surface-2)] p-3 text-gray-400"
              >
                <span>{m.player.nickname}</span>
                <span className="text-sm">
                  {fmt(m.joinedAt)} → {fmt(m.leftAt!)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}