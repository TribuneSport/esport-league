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

export type MatchResult = {
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
};

export type StandingsConfig = {
  pointsWin: number;
  pointsDraw: number;
  pointsLoss: number;
  tiebreakers: readonly string[];
};

export type FormResult = "W" | "D" | "L";

export type StandingRow = {
  teamId: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  scoreFor: number;
  scoreAgainst: number;
  difference: number;
  points: number;
  form: FormResult[];
};

function emptyRow(teamId: string): StandingRow {
  return {
    teamId,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    scoreFor: 0,
    scoreAgainst: 0,
    difference: 0,
    points: 0,
    form: [],
  };
}

function applyResult(
  row: StandingRow,
  scored: number,
  conceded: number,
  config: StandingsConfig,
): void {
  row.played += 1;
  row.scoreFor += scored;
  row.scoreAgainst += conceded;
  row.difference = row.scoreFor - row.scoreAgainst;
  if (scored > conceded) {
    row.wins += 1;
    row.points += config.pointsWin;
    row.form.push("W");
  } else if (scored === conceded) {
    row.draws += 1;
    row.points += config.pointsDraw;
    row.form.push("D");
  } else {
    row.losses += 1;
    row.points += config.pointsLoss;
    row.form.push("L");
  }
}

function buildRows(
  teamIds: readonly string[],
  results: readonly MatchResult[],
  config: StandingsConfig,
): Map<string, StandingRow> {
  const rows = new Map<string, StandingRow>();
  for (const id of teamIds) rows.set(id, emptyRow(id));
  for (const r of results) {
    const home = rows.get(r.homeTeamId);
    const away = rows.get(r.awayTeamId);
    if (!home || !away) continue;
    applyResult(home, r.homeScore, r.awayScore, config);
    applyResult(away, r.awayScore, r.homeScore, config);
  }
  return rows;
}

function compareTuples(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

// Trie par valeur décroissante et regroupe les équipes à égalité.
function splitByTuple(ids: string[], tupleOf: (id: string) => number[]): string[][] {
  const sorted = [...ids].sort((a, b) => compareTuples(tupleOf(b), tupleOf(a)));
  const groups: string[][] = [];
  for (const id of sorted) {
    const last = groups[groups.length - 1];
    if (last && compareTuples(tupleOf(last[0]), tupleOf(id)) === 0) {
      last.push(id);
    } else {
      groups.push([id]);
    }
  }
  return groups;
}

const DIFFERENCE_KEYS = new Set([
  "goal_difference",
  "round_difference",
  "map_difference",
  "game_difference",
  "score_difference",
]);
const SCORE_FOR_KEYS = new Set(["goals_for", "score_for"]);

// Classement : points, puis critères de départage dans l'ordre configuré.
// Si des équipes restent à égalité, l'ordre de la liste fournie fait foi.
export function computeStandings(
  teamIds: readonly string[],
  results: readonly MatchResult[],
  config: StandingsConfig,
): StandingRow[] {
  const rows = buildRows(teamIds, results, config);
  const order = new Map<string, number>();
  teamIds.forEach((id, index) => order.set(id, index));
  const rowOf = (id: string): StandingRow => rows.get(id) as StandingRow;

  let tiers: string[][] = splitByTuple([...teamIds], (id) => [rowOf(id).points]);

  for (const key of config.tiebreakers) {
    const next: string[][] = [];
    for (const tier of tiers) {
      if (tier.length < 2) {
        next.push(tier);
      } else if (DIFFERENCE_KEYS.has(key)) {
        next.push(...splitByTuple(tier, (id) => [rowOf(id).difference]));
      } else if (SCORE_FOR_KEYS.has(key)) {
        next.push(...splitByTuple(tier, (id) => [rowOf(id).scoreFor]));
      } else if (key === "wins") {
        next.push(...splitByTuple(tier, (id) => [rowOf(id).wins]));
      } else if (key === "head_to_head") {
        const inTier = new Set(tier);
        const mini = buildRows(
          tier,
          results.filter((r) => inTier.has(r.homeTeamId) && inTier.has(r.awayTeamId)),
          config,
        );
        next.push(
          ...splitByTuple(tier, (id) => {
            const m = mini.get(id) as StandingRow;
            return [m.points, m.difference, m.scoreFor];
          }),
        );
      } else {
        next.push(tier);
      }
    }
    tiers = next;
  }

  const ordered = tiers.flatMap((tier) =>
    [...tier].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0)),
  );
  return ordered.map((id) => {
    const row = rowOf(id);
    return { ...row, form: row.form.slice(-5) };
  });
}

export type BracketMatch = {
  round: number;
  position: number;
  home: string | null;
  away: string | null;
  nextRound: number | null;
  nextPosition: number | null;
  nextSlot: "HOME" | "AWAY" | null;
  bye: boolean;
};

// Ordre des têtes de série dans un tableau : 1 contre le dernier, etc.
// Pour 8 : 1-8, 4-5, 2-7, 3-6 (les deux meilleures têtes ne se croisent qu'en finale).
export function seedOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) {
    const n = order.length * 2;
    order = order.flatMap((s) => [s, n + 1 - s]);
  }
  return order;
}

export function knockoutRoundName(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  if (fromEnd === 0) return "Finale";
  if (fromEnd === 1) return "Demi-finales";
  if (fromEnd === 2) return "Quarts de finale";
  if (fromEnd === 3) return "Huitièmes de finale";
  if (fromEnd === 4) return "Seizièmes de finale";
  return `Tour ${round}`;
}

// Tableau à élimination directe. La première équipe de la liste est la tête de série 1.
// Quand le nombre d'équipes n'est pas une puissance de 2, les meilleures têtes de série
// sont exemptées du premier tour (match marqué « bye », sans adversaire).
export function generateKnockoutBracket(teams: readonly string[]): BracketMatch[] {
  const n = teams.length;
  if (n < 2) throw new Error("Il faut au moins 2 équipes.");
  if (new Set(teams).size !== n) {
    throw new Error("La liste contient des équipes en double.");
  }

  let size = 1;
  while (size < n) size *= 2;
  const rounds = Math.round(Math.log2(size));
  const order = seedOrder(size);

  const result: BracketMatch[] = [];
  for (let r = 1; r <= rounds; r++) {
    const count = size / Math.pow(2, r);
    for (let i = 0; i < count; i++) {
      let home: string | null = null;
      let away: string | null = null;
      let bye = false;
      if (r === 1) {
        const a = order[2 * i];
        const b = order[2 * i + 1];
        home = a <= n ? teams[a - 1] : null;
        away = b <= n ? teams[b - 1] : null;
        bye = home === null || away === null;
      }
      const last = r === rounds;
      result.push({
        round: r,
        position: i,
        home,
        away,
        nextRound: last ? null : r + 1,
        nextPosition: last ? null : Math.floor(i / 2),
        nextSlot: last ? null : i % 2 === 0 ? "HOME" : "AWAY",
        bye,
      });
    }
  }
  return result;
}