import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@esport/database";

export const dynamic = "force-dynamic";

const roleLabels: Record<string, string> = {
  CAPTAIN: "Capitaine",
  MANAGER: "Responsable",
  PLAYER: "Joueur",
  SUBSTITUTE: "Remplaçant",
};

export default async function EquipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const team = await prisma.team.findUnique({
    where: { id },
    include: {
      game: true,
      gameMode: true,
      members: {
        where: { leftAt: null },
        include: { player: true },
        orderBy: { joinedAt: "asc" },
      },
    },
  });

  if (!team) notFound();

  const sizeText =
    team.gameMode.minTeamSize === team.gameMode.maxTeamSize
      ? `${team.gameMode.maxTeamSize} joueur(s)`
      : `${team.gameMode.minTeamSize} à ${team.gameMode.maxTeamSize} joueurs`;

  return (
    <main className="min-h-screen bg-[#0a1128] p-8 text-white">
      <Link href="/equipes" className="text-sm text-blue-300 underline">
        ← Équipes
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-blue-400">{team.name}</h1>
      <p className="mt-1 text-blue-200">
        {team.game.name} · {team.gameMode.name}
      </p>
      <p className="text-sm text-gray-400">Effectif attendu : {sizeText}</p>
      {team.description && (
        <p className="mt-3 max-w-xl text-gray-300">{team.description}</p>
      )}

      <h2 className="mt-8 text-xl font-semibold">
        Membres ({team.members.length})
      </h2>
      <ul className="mt-3 max-w-xl space-y-2">
        {team.members.map((m) => (
          <li
            key={m.id}
            className="flex items-center justify-between rounded-lg border border-blue-500/30 bg-[#111a3a] p-3"
          >
            <div>
              <p className="font-semibold">{m.player.nickname}</p>
              {m.player.inGameId && (
                <p className="text-sm text-gray-400">
                  ID de jeu : {m.player.inGameId}
                </p>
              )}
            </div>
            <span className="text-sm text-blue-200">
              {roleLabels[m.role] ?? m.role}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}