import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";
import { statusLabels } from "@/lib/labels";

export const dynamic = "force-dynamic";

const roleLabels: Record<string, string> = {
  OWNER: "Organisateur",
  COMPETITION_ADMIN: "Administrateur de compétition",
};

export default async function OrganisationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const organization = await prisma.organization.findFirst({
    where: { id, members: { some: { userId: user.id } } },
    include: {
      members: { include: { user: true }, orderBy: { createdAt: "asc" } },
      competitions: {
        include: { game: true, gameMode: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!organization) notFound();

  const myRole = organization.members.find((m) => m.userId === user.id)?.role;
  const canCreate = myRole === "OWNER" || myRole === "COMPETITION_ADMIN";

  return (
    <main className="min-h-screen p-8 text-white">
      <Link href="/organisations" className="text-sm text-blue-300 underline">
        ← Mes organisations
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-blue-400">
        {organization.name}
      </h1>
      {organization.description && (
        <p className="mt-3 max-w-xl text-gray-300">
          {organization.description}
        </p>
      )}

      <div className="mt-8 flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">
          Compétitions ({organization.competitions.length})
        </h2>
        {canCreate && (
          <Link
            href={`/organisations/${organization.id}/competitions/nouvelle`}
            className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold hover:bg-blue-400"
          >
            Créer une compétition
          </Link>
        )}
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {organization.competitions.length === 0 && (
          <li className="text-gray-400">
            Aucune compétition pour le moment.
          </li>
        )}
        {organization.competitions.map((c) => (
          <li key={c.id}>
            <Link
              href={`/competitions/${c.id}`}
              className="block rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4 hover:border-blue-400"
            >
              <p className="font-semibold">{c.name}</p>
              <p className="text-sm text-blue-200">
                {c.game.name} · {c.gameMode.name}
              </p>
              <p className="text-sm text-gray-400">
                {statusLabels[c.status] ?? c.status}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-xl font-semibold">
        Équipe d’organisation ({organization.members.length})
      </h2>
      <ul className="mt-3 max-w-xl space-y-2">
        {organization.members.map((m) => (
          <li
            key={m.id}
            className="flex items-center justify-between rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-3"
          >
            <span className="font-semibold">{m.user.displayName}</span>
            <span className="text-sm text-blue-200">
              {roleLabels[m.role] ?? m.role}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}