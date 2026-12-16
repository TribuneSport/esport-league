import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, Prisma } from "@esport/database";
import { statusLabels } from "@/lib/labels";
import { Avatar } from "@/components/avatar";
import { TournamentCard } from "@/components/tournament-card";

export const dynamic = "force-dynamic";

export default async function OrganisateurPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const organization = await prisma.organization.findFirst({
    where: { slug, status: "ACTIVE" },
  });
  if (!organization) notFound();

  const publicWhere: Prisma.CompetitionWhereInput = {
    organizationId: organization.id,
    visibility: "PUBLIC",
    status: { not: "DRAFT" },
  };

  const [competitions, competitionCount, teamCount, matchCount] = await Promise.all([
    prisma.competition.findMany({
      where: publicWhere,
      include: {
        game: true,
        gameMode: true,
        _count: { select: { registrations: { where: { status: "ACCEPTED" } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.competition.count({ where: publicWhere }),
    prisma.competitionRegistration.count({
      where: { status: "ACCEPTED", competition: publicWhere },
    }),
    prisma.match.count({
      where: { status: "VALIDATED", competition: publicWhere },
    }),
  ]);

  return (
    <main className="mx-auto min-h-screen max-w-6xl p-6 text-white">
      <section className="hero-bg rounded-2xl border border-blue-500/20 p-8">
        <div className="flex flex-wrap items-center gap-5">
          <Avatar name={organization.name} size={88} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
              Organisateur
            </p>
            <h1 className="font-display text-3xl font-extrabold">{organization.name}</h1>
            {organization.description && (
              <p className="mt-2 max-w-2xl text-gray-300">{organization.description}</p>
            )}
          </div>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-3 sm:max-w-md">
          <div className="glass rounded-lg p-3">
            <p className="font-display text-2xl font-extrabold text-gradient">{competitionCount}</p>
            <p className="text-xs text-gray-400">Tournois</p>
          </div>
          <div className="glass rounded-lg p-3">
            <p className="font-display text-2xl font-extrabold text-gradient">{teamCount}</p>
            <p className="text-xs text-gray-400">Inscriptions</p>
          </div>
          <div className="glass rounded-lg p-3">
            <p className="font-display text-2xl font-extrabold text-gradient">{matchCount}</p>
            <p className="text-xs text-gray-400">Matchs joués</p>
          </div>
        </div>
      </section>

      <h2 className="mt-10 text-xl font-bold uppercase">Ses tournois</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {competitions.length === 0 && (
          <li className="text-gray-400">Aucun tournoi public pour le moment.</li>
        )}
        {competitions.map((c) => (
          <li key={c.id}>
            <TournamentCard
              href={`/competitions/${c.id}`}
              name={c.name}
              gameName={c.game.name}
              accent={c.game.accentColor}
              modeName={c.gameMode.name}
              registered={c._count.registrations}
              max={c.maxTeams}
              statusLabel={statusLabels[c.status] ?? c.status}
              startsAt={c.startsAt}
            />
          </li>
        ))}
      </ul>
      {competitionCount > competitions.length && (
        <p className="mt-4 text-sm text-gray-400">
          Et {competitionCount - competitions.length} autre(s) tournoi(s).{" "}
          <Link href={`/competitions?q=${encodeURIComponent(organization.name)}`} className="text-blue-300 underline">
            Tout voir
          </Link>
        </p>
      )}
    </main>
  );
}