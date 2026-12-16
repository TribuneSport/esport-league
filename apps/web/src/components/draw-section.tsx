import Link from "next/link";
import { prisma } from "@esport/database";
import {
  proposeDraw,
  validateDraw,
} from "@/app/competitions/[id]/tirage/actions";

type CompetitionLite = { id: string; status: string; format: string };

const SUPPORTED: string[] = ["LEAGUE", "LEAGUE_HOME_AWAY", "KNOCKOUT"];

const primaryBtn =
  "rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold hover:bg-blue-400";
const secondaryBtn =
  "rounded-md border border-blue-500/40 px-4 py-2 text-sm text-blue-200 hover:bg-blue-500/10";

export async function DrawSection({
  competition,
  isAdmin,
}: {
  competition: CompetitionLite;
  isAdmin: boolean;
}) {
  const draws = await prisma.draw.findMany({
    where: {
      competitionId: competition.id,
      status: { in: ["PROPOSED", "VALIDATED"] },
    },
    orderBy: { createdAt: "desc" },
  });
  const validated = draws.find((d) => d.status === "VALIDATED");
  const proposal = draws.find((d) => d.status === "PROPOSED");

  const shown = validated ?? (isAdmin ? proposal : undefined);
  if (!shown && !isAdmin) return null;

  const supported = SUPPORTED.includes(competition.format);
  const canPropose =
    isAdmin && supported && competition.status === "REGISTRATION_CLOSED";

  const rawOrder = shown?.order;
  const orderIds = Array.isArray(rawOrder)
    ? rawOrder.filter((x): x is string => typeof x === "string")
    : [];
  const teams = orderIds.length
    ? await prisma.team.findMany({
        where: { id: { in: orderIds } },
        select: { id: true, name: true },
      })
    : [];
  const nameById = new Map(teams.map((t) => [t.id, t.name]));

  return (
    <section id="tirage">
      <h2 className="mt-8 text-xl font-semibold">Tirage au sort et calendrier</h2>

      {validated && (
        <p className="mt-2 text-sm text-gray-300">
          Tirage validé le{" "}
          {validated.validatedAt?.toLocaleDateString("fr-FR") ?? "—"} (référence{" "}
          {validated.seed}).{" "}
          <Link
            href={`/competitions/${competition.id}/calendrier`}
            className="text-blue-300 underline"
          >
            Voir le calendrier
          </Link>
        </p>
      )}

      {!validated && proposal && isAdmin && (
        <p className="mt-2 text-sm text-yellow-200">
          Proposition de tirage (référence {proposal.seed}) : elle n’est pas
          encore validée. Tu peux la valider ou recommencer.
        </p>
      )}

      {shown && orderIds.length > 0 && (
        <>
          <p className="mt-3 text-sm text-gray-400">
            Ordre du tirage (il détermine les journées et les affiches) :
          </p>
          <ol className="mt-2 max-w-xl list-inside list-decimal space-y-1 text-gray-200">
            {orderIds.map((id) => (
              <li key={id}>{nameById.get(id) ?? "Équipe inconnue"}</li>
            ))}
          </ol>
        </>
      )}

      {isAdmin && !validated && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {!supported && (
            <p className="text-sm text-gray-400">
              Le tirage des coupes à élimination directe arrive prochainement.
            </p>
          )}

          {supported && competition.status === "REGISTRATION_OPEN" && (
            <p className="text-sm text-gray-400">
              Ferme les inscriptions pour lancer le tirage.
            </p>
          )}

          {canPropose && (
            <form action={proposeDraw}>
              <input type="hidden" name="competitionId" value={competition.id} />
              <button type="submit" className={proposal ? secondaryBtn : primaryBtn}>
                {proposal ? "Recommencer le tirage" : "Lancer le tirage"}
              </button>
            </form>
          )}

          {canPropose && proposal && (
            <form action={validateDraw}>
              <input type="hidden" name="drawId" value={proposal.id} />
              <button type="submit" className={primaryBtn}>
                Valider et générer le calendrier
              </button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}