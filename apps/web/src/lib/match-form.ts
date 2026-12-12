import { prisma } from "@esport/database";
import type { ValidationRules } from "@esport/competition-engine";

export type GoalInput = {
  side: "HOME" | "AWAY";
  playerId: string | null;
  minute: number | null;
};

export async function getValidationRules(gameId: string): Promise<ValidationRules> {
  const rule = await prisma.gameRule.findUnique({
    where: { gameId_key: { gameId, key: "result.validation" } },
  });
  const value =
    rule && typeof rule.value === "object" && rule.value !== null && !Array.isArray(rule.value)
      ? (rule.value as Record<string, unknown>)
      : {};
  return {
    requireScorers: value.requireScorers === true,
    requireScorerMinutes: value.requireScorerMinutes === true,
    minuteTolerance:
      typeof value.minuteTolerance === "number" ? value.minuteTolerance : 0,
  };
}

type Parsed =
  | { ok: true; homeScore: number; awayScore: number; goals: GoalInput[] }
  | { ok: false; error: string };

function parseScore(value: FormDataEntryValue | null): number | null {
  const raw = String(value ?? "").trim();
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 30 ? n : null;
}

export function parseResultForm(
  formData: FormData,
  rules: ValidationRules,
  homePlayers: Set<string>,
  awayPlayers: Set<string>,
): Parsed {
  const homeScore = parseScore(formData.get("homeScore"));
  const awayScore = parseScore(formData.get("awayScore"));
  if (homeScore === null || awayScore === null) {
    return { ok: false, error: "Les scores doivent être des nombres entiers entre 0 et 30." };
  }

  const goals: GoalInput[] = [];
  if (rules.requireScorers) {
    const sides = [
      { side: "HOME" as const, prefix: "home", label: "domicile", count: homeScore, players: homePlayers },
      { side: "AWAY" as const, prefix: "away", label: "extérieur", count: awayScore, players: awayPlayers },
    ];
    for (const s of sides) {
      for (let i = 0; i < s.count; i++) {
        const playerId = String(formData.get(`${s.prefix}Scorer_${i}`) ?? "");
        if (!playerId || !s.players.has(playerId)) {
          return { ok: false, error: `But ${i + 1} (${s.label}) : choisis le buteur.` };
        }
        const rawMinute = String(formData.get(`${s.prefix}Minute_${i}`) ?? "").trim();
        let minute: number | null = null;
        if (rawMinute === "") {
          if (rules.requireScorerMinutes) {
            return { ok: false, error: `But ${i + 1} (${s.label}) : la minute est obligatoire.` };
          }
        } else {
          const n = Number(rawMinute);
          if (!Number.isInteger(n) || n < 1 || n > 130) {
            return { ok: false, error: `But ${i + 1} (${s.label}) : la minute doit être comprise entre 1 et 130.` };
          }
          minute = n;
        }
        goals.push({ side: s.side, playerId, minute });
      }
    }
  }

  return { ok: true, homeScore, awayScore, goals };
}