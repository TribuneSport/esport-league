export type Fixture = { home: string; away: string };

function hashSeed(seed: string): number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export function createRng(seed: string): () => number {
  let a = hashSeed(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], seed: string): T[] {
  const result = [...items];
  const rng = createRng(seed);
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

// Tirage aléatoire reproductible : le résultat ne dépend que de la graine
// et de l'ensemble des équipes, pas de l'ordre dans lequel elles sont fournies.
export function drawRandomOrder(teamIds: readonly string[], seed: string): string[] {
  return shuffle([...teamIds].sort(), seed);
}

// Méthode du cercle. Nombre impair d'équipes : une équipe est au repos à chaque journée.
export function generateRoundRobin(
  teams: readonly string[],
  doubleRound = false,
): Fixture[][] {
  if (teams.length < 2) throw new Error("Il faut au moins 2 équipes.");
  if (new Set(teams).size !== teams.length) {
    throw new Error("La liste contient des équipes en double.");
  }

  const slots: (string | null)[] = [...teams];
  if (slots.length % 2 === 1) slots.push(null);
  const n = slots.length;

  const firstLeg: Fixture[][] = [];
  let arr: (string | null)[] = slots;

  for (let r = 0; r < n - 1; r++) {
    const round: Fixture[] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a === null || b === null) continue;
      const swap = i === 0 && r % 2 === 1;
      round.push(swap ? { home: b, away: a } : { home: a, away: b });
    }
    firstLeg.push(round);
    arr = [arr[0], arr[n - 1], ...arr.slice(1, n - 1)];
  }

  if (!doubleRound) return firstLeg;

  const secondLeg = firstLeg.map((round) =>
    round.map((f) => ({ home: f.away, away: f.home })),
  );
  return [...firstLeg, ...secondLeg];
}

export type ReportGoal = {
  side: "HOME" | "AWAY";
  playerId: string | null;
  minute: number | null;
};

export type ReportData = {
  homeScore: number;
  awayScore: number;
  goals: ReportGoal[];
};

export type ValidationRules = {
  requireScorers: boolean;
  requireScorerMinutes: boolean;
  minuteTolerance?: number;
};

export type ComparisonOutcome = "MATCH" | "SCORE_MISMATCH" | "DETAILS_MISMATCH";

// Compare les déclarations des deux équipes.
// MATCH : concordantes. SCORE_MISMATCH : scores différents (litige).
// DETAILS_MISMATCH : même score mais buteurs ou minutes différents (vérification).
export function compareReports(
  a: ReportData,
  b: ReportData,
  rules: ValidationRules,
): ComparisonOutcome {
  if (a.homeScore !== b.homeScore || a.awayScore !== b.awayScore) {
    return "SCORE_MISMATCH";
  }
  if (!rules.requireScorers) return "MATCH";

  const group = (report: ReportData) => {
    const map = new Map<string, (number | null)[]>();
    for (const goal of report.goals) {
      const key = `${goal.side}|${goal.playerId ?? ""}`;
      const list = map.get(key) ?? [];
      list.push(goal.minute);
      map.set(key, list);
    }
    return map;
  };

  const ga = group(a);
  const gb = group(b);
  if (ga.size !== gb.size) return "DETAILS_MISMATCH";

  const tolerance = rules.minuteTolerance ?? 0;
  for (const [key, minutesA] of ga) {
    const minutesB = gb.get(key);
    if (!minutesB || minutesB.length !== minutesA.length) return "DETAILS_MISMATCH";
    if (!rules.requireScorerMinutes) continue;

    const sa = [...minutesA].sort((x, y) => (x ?? 0) - (y ?? 0));
    const sb = [...minutesB].sort((x, y) => (x ?? 0) - (y ?? 0));
    for (let i = 0; i < sa.length; i++) {
      const x = sa[i];
      const y = sb[i];
      if (x === null || y === null) return "DETAILS_MISMATCH";
      if (Math.abs(x - y) > tolerance) return "DETAILS_MISMATCH";
    }
  }
  return "MATCH";
}