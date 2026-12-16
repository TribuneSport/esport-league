import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, Prisma } from "@esport/database";
import { getSession } from "@/lib/session";
import { formatLabels, statusLabels, visibilityLabels } from "@/lib/labels";
import { setCompetitionStatus } from "./actions";
import { AutoRefresh } from "@/components/auto-refresh";
import { RegistrationsSection } from "@/components/registrations-section";
import { DrawSection } from "@/components/draw-section";
import { DisputesSection } from "@/components/disputes-section";
import { ProgressSection } from "@/components/progress-section";

export const dynamic = "force-dynamic";

const fmtDate = (d: Date | null) => (d ? d.toLocaleDateString("fr-FR") : "—");

const nextAction: Record<string, { next: string; label: string }> = {
  DRAFT: { next: "REGISTRATION_OPEN", label: "Ouvrir les inscriptions" },
  REGISTRATION_OPEN: { next: "REGISTRATION_CLOSED", label: "Fermer les inscriptions" },
  REGISTRATION_CLOSED: { next: "REGISTRATION_OPEN", label: "Rouvrir les inscriptions" },
};

export default async function CompetitionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { id } = await params;
  const { erreur } = await searchParams;
  const session = await getSession();

  const access: Prisma.CompetitionWhereInput[] = [
    { visibility: "PUBLIC", status: { not: "DRAFT" } },
  ];
  if (session) {
    access.push({
      organization: { members: { some: { userId: session.user.id } } },
    });
  }

  const competition = await prisma.competition.findFirst({
    where: { id, OR: access },
    include: { organization: true, game: true, gameMode: true },
  });
  if (!competition) notFound();

  const isAdmin = session
    ? Boolean(
        await prisma.organizationMember.findFirst({
          where: {
            organizationId: competition.organizationId,
            userId: session.user.id,
            role: { in: ["OWNER", "COMPETITION_ADMIN"] },
          },
        }),
      )
    : false;

  const action = nextAction[competition.status];

  return (
    <main className="min-h-screen p-8 text-white">
      <Link href="/competitions" className="text-sm text-blue-300 underline">
        ← Compétitions
      </Link>
      <AutoRefresh seconds={15} />
      <h1 className="mt-4 text-3xl font-bold text-blue-400">{competition.name}</h1>
      <p className="mt-1 text-blue-200">
        <Link href={`/jeux/${competition.game.slug}`} className="hover:underline">
          {competition.game.name}
        </Link>{" "}
        · {competition.gameMode.name}
      </p>
      <p className="text-sm text-gray-400">
        Organisée par <Link href={`/organisateurs/${competition.organization.slug}`} className="text-blue-300 hover:underline">{competition.organization.name}</Link>
      </p>

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <span className="rounded-full bg-blue-500/20 px-3 py-1 text-blue-200">
          {statusLabels[competition.status] ?? competition.status}
        </span>
        <span className="rounded-full bg-blue-500/10 px-3 py-1 text-gray-300">
          {formatLabels[competition.format] ?? competition.format}
        </span>
        <span className="rounded-full bg-blue-500/10 px-3 py-1 text-gray-300">
          {visibilityLabels[competition.visibility] ?? competition.visibility}
        </span>
      </div>

      {(competition.status === "IN_PROGRESS" ||
        competition.status === "FINISHED") && (
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href={`/competitions/${competition.id}/calendrier`}
            className="inline-block rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold hover:bg-blue-400"
          >
            Voir le calendrier
          </Link>
          <Link
            href={`/competitions/${competition.id}/classement`}
            className="inline-block rounded-md border border-blue-500/40 px-4 py-2 text-sm text-blue-200 hover:bg-blue-500/10"
          >
            Classement
          </Link>
          {competition.format === "KNOCKOUT" && (
            <Link
              href={`/competitions/${competition.id}/tableau`}
              className="inline-block rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold hover:bg-blue-400"
            >
              Voir le tableau
            </Link>
          )}
        </div>
      )}

      {erreur && (
        <p className="mt-6 max-w-xl rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
          {erreur}
        </p>
      )}

      {isAdmin && action && (
        <form action={setCompetitionStatus} className="mt-6">
          <input type="hidden" name="competitionId" value={competition.id} />
          <input type="hidden" name="next" value={action.next} />
          <button
            type="submit"
            className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold hover:bg-blue-400"
          >
            {action.label}
          </button>
        </form>
      )}

      {isAdmin && (
        <div className="mt-4 flex gap-3 text-sm">
          <Link
            href={`/competitions/${competition.id}/modifier`}
            className="rounded-md border border-blue-500/40 px-3 py-1 text-blue-200 hover:bg-blue-500/10"
          >
            Modifier
          </Link>
          {["DRAFT", "REGISTRATION_OPEN", "REGISTRATION_CLOSED"].includes(
            competition.status,
          ) && (
            <Link
              href={`/competitions/${competition.id}/supprimer`}
              className="rounded-md border border-red-500/40 px-3 py-1 text-red-300 hover:bg-red-500/10"
            >
              Supprimer
            </Link>
          )}
        </div>
      )}

      {competition.description && (
        <p className="mt-6 max-w-xl text-gray-300">{competition.description}</p>
      )}

      <dl className="mt-6 grid max-w-xl grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-3">
          <dt className="text-gray-400">Effectif max par équipe</dt>
          <dd className="font-semibold">
            {competition.maxPlayersPerTeam ?? competition.gameMode.maxTeamSize}
            {competition.maxPlayersPerTeam === null ? " (mode de jeu)" : ""}
          </dd>
        </div>
        <div className="rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-3">
          <dt className="text-gray-400">Remplaçants max (inclus)</dt>
          <dd className="font-semibold">
            {competition.maxSubstitutesPerTeam ?? "Non limité"}
          </dd>
        </div>
        <div className="rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-3">
          <dt className="text-gray-400">Équipes maximum</dt>
          <dd className="font-semibold">{competition.maxTeams}</dd>
        </div>
        <div className="rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-3">
          <dt className="text-gray-400">Barème (V · N · D)</dt>
          <dd className="font-semibold">
            {competition.pointsWin} · {competition.pointsDraw} · {competition.pointsLoss}
          </dd>
        </div>
        <div className="rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-3">
          <dt className="text-gray-400">Début</dt>
          <dd className="font-semibold">{fmtDate(competition.startsAt)}</dd>
        </div>
        <div className="rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-3">
          <dt className="text-gray-400">Fin</dt>
          <dd className="font-semibold">{fmtDate(competition.endsAt)}</dd>
        </div>
      </dl>

      {competition.rules && (
        <>
          <h2 className="mt-8 text-xl font-semibold">Règlement</h2>
          <p className="mt-2 max-w-xl whitespace-pre-wrap text-gray-300">
            {competition.rules}
          </p>
        </>
      )}

      <RegistrationsSection competition={competition} isAdmin={isAdmin} />
      <DrawSection competition={competition} isAdmin={isAdmin} />
      {isAdmin && <DisputesSection competitionId={competition.id} />}
      <ProgressSection competition={competition} isAdmin={isAdmin} />
    </main>
  );
}