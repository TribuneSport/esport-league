import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";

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
    },
  });

  if (!organization) notFound();

  return (
    <main className="min-h-screen bg-[#0a1128] p-8 text-white">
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

      <h2 className="mt-8 text-xl font-semibold">
        Équipe d’organisation ({organization.members.length})
      </h2>
      <ul className="mt-3 max-w-xl space-y-2">
        {organization.members.map((m) => (
          <li
            key={m.id}
            className="flex items-center justify-between rounded-lg border border-blue-500/30 bg-[#111a3a] p-3"
          >
            <span className="font-semibold">{m.user.displayName}</span>
            <span className="text-sm text-blue-200">
              {roleLabels[m.role] ?? m.role}
            </span>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-xl font-semibold">Compétitions</h2>
      <p className="mt-2 text-gray-400">
        Les compétitions de l’organisation apparaîtront ici.
      </p>
    </main>
  );
}