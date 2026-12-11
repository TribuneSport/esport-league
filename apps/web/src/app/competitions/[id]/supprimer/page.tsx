import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@esport/database";
import { getOrgOwner } from "@/lib/org";
import { deleteCompetition } from "./actions";

export const dynamic = "force-dynamic";

export default async function SupprimerCompetitionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const competition = await prisma.competition.findUnique({ where: { id } });
  if (!competition) notFound();

  const owner = await getOrgOwner(competition.organizationId);
  if (!owner) {
    redirect(
      `/competitions/${id}?erreur=${encodeURIComponent("Seul l’organisateur peut supprimer une compétition.")}`,
    );
  }

  if (!["DRAFT", "REGISTRATION_OPEN", "REGISTRATION_CLOSED"].includes(competition.status)) {
    redirect(
      `/competitions/${id}?erreur=${encodeURIComponent("Une compétition lancée ne peut plus être supprimée.")}`,
    );
  }

  return (
    <main className="min-h-screen bg-[#0a1128] p-8 text-white">
      <Link href={`/competitions/${id}`} className="text-sm text-blue-300 underline">
        ← {competition.name}
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-red-400">
        Supprimer la compétition
      </h1>

      <div className="mt-6 max-w-xl rounded-lg border border-red-500/40 bg-red-500/10 p-6">
        <p>
          Tu vas supprimer définitivement <strong>{competition.name}</strong>.
          Cette action est irréversible : la compétition et toutes ses données
          seront effacées.
        </p>
        <form action={deleteCompetition} className="mt-6 flex gap-3">
          <input type="hidden" name="competitionId" value={competition.id} />
          <button
            type="submit"
            className="rounded-md bg-red-600 px-4 py-2 font-semibold hover:bg-red-500"
          >
            Supprimer définitivement
          </button>
          <Link
            href={`/competitions/${id}`}
            className="rounded-md border border-blue-500/40 px-4 py-2 text-blue-200 hover:bg-blue-500/10"
          >
            Annuler
          </Link>
        </form>
      </div>
    </main>
  );
}