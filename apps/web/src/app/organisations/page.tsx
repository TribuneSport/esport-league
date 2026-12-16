import Link from "next/link";
import { prisma } from "@esport/database";
import { requireUser } from "@/lib/session";
import { createOrganization } from "./actions";

export const dynamic = "force-dynamic";

const roleLabels: Record<string, string> = {
  OWNER: "Organisateur",
  COMPETITION_ADMIN: "Administrateur de compétition",
};

export default async function OrganisationsPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const user = await requireUser();
  const { erreur } = await searchParams;

  const memberships = await prisma.organizationMember.findMany({
    where: { userId: user.id },
    include: { organization: true },
    orderBy: { createdAt: "desc" },
  });

  const inputClass =
    "w-full rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-white outline-none focus:border-blue-400";

  return (
    <main className="min-h-screen p-8 text-white">
      <Link href="/" className="text-sm text-blue-300 underline">
        ← Accueil
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-blue-400">
        Mes organisations
      </h1>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {memberships.length === 0 && (
          <li className="text-gray-400">
            Tu n’as pas encore d’organisation.
          </li>
        )}
        {memberships.map((m) => (
          <li
            key={m.id}
            className="rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4"
          >
            <Link href={`/organisations/${m.organization.id}`} className="font-semibold text-white hover:text-blue-300 hover:underline">{m.organization.name}</Link>
            <p className="text-sm text-blue-200">
              {roleLabels[m.role] ?? m.role}
            </p>
            {m.organization.description && (
              <p className="mt-2 text-sm text-gray-400">
                {m.organization.description}
              </p>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-10 max-w-md rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-6">
        <h2 className="text-xl font-semibold">Créer une organisation</h2>
        <form action={createOrganization} className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-sm text-gray-300">Nom</label>
            <input name="name" className={inputClass} required minLength={3} maxLength={60} />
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
            Créer
          </button>
        </form>
      </div>
    </main>
  );
}