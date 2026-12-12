import { test } from "node:test";
import assert from "node:assert/strict";
import { compareReports, computeStandings, drawRandomOrder, generateRoundRobin, shuffle } from "./index.ts";

const teams = (n: number) => Array.from({ length: n }, (_, i) => `T${i + 1}`);
const pairKey = (a: string, b: string) => [a, b].sort().join("|");

test("championnat simple : chaque paire se rencontre une seule fois", () => {
  for (let n = 2; n <= 16; n++) {
    const rounds = generateRoundRobin(teams(n));
    const expectedRounds = n % 2 === 0 ? n - 1 : n;
    assert.equal(rounds.length, expectedRounds, `nombre de journées pour n=${n}`);

    const seen = new Set<string>();
    for (const round of rounds) {
      const inRound = new Set<string>();
      for (const f of round) {
        assert.ok(
          !inRound.has(f.home) && !inRound.has(f.away),
          `une équipe joue deux fois dans la même journée (n=${n})`,
        );
        inRound.add(f.home);
        inRound.add(f.away);
        const key = pairKey(f.home, f.away);
        assert.ok(!seen.has(key), `rencontre en double ${key} (n=${n})`);
        seen.add(key);
      }
    }
    assert.equal(seen.size, (n * (n - 1)) / 2, `nombre de matchs pour n=${n}`);
  }
});

test("aller-retour : chaque équipe reçoit et se déplace une fois chez chaque adversaire", () => {
  for (let n = 2; n <= 12; n++) {
    const rounds = generateRoundRobin(teams(n), true);
    const single = n % 2 === 0 ? n - 1 : n;
    assert.equal(rounds.length, single * 2, `nombre de journées pour n=${n}`);

    const ordered = new Set<string>();
    for (const round of rounds) {
      for (const f of round) {
        const key = `${f.home}>${f.away}`;
        assert.ok(!ordered.has(key), `match en double ${key} (n=${n})`);
        ordered.add(key);
      }
    }
    assert.equal(ordered.size, n * (n - 1), `nombre de matchs pour n=${n}`);
  }
});

test("nombre impair d'équipes : chaque équipe est au repos exactement une fois", () => {
  const rounds = generateRoundRobin(teams(5));
  assert.equal(rounds.length, 5);
  for (const team of teams(5)) {
    const played = rounds.filter((round) =>
      round.some((f) => f.home === team || f.away === team),
    ).length;
    assert.equal(played, 4, `${team} doit jouer 4 journées sur 5`);
  }
});

test("erreurs : moins de 2 équipes ou équipes en double", () => {
  assert.throws(() => generateRoundRobin(["A"]));
  assert.throws(() => generateRoundRobin([]));
  assert.throws(() => generateRoundRobin(["A", "A", "B"]));
});

test("mélange : reproductible avec la même graine, et simple permutation", () => {
  const base = teams(20);
  const a = shuffle(base, "alpha");
  const b = shuffle(base, "alpha");
  const c = shuffle(base, "beta");
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.deepEqual([...a].sort(), [...base].sort());
});

test("tirage : ne dépend pas de l'ordre d'entrée des équipes", () => {
  const x = drawRandomOrder(["b", "a", "c", "d"], "graine");
  const y = drawRandomOrder(["d", "c", "b", "a"], "graine");
  assert.deepEqual(x, y);
});

const strictRules = { requireScorers: true, requireScorerMinutes: false };
const goal = (side: "HOME" | "AWAY", playerId: string, minute: number | null = null) => ({
  side,
  playerId,
  minute,
});

test("comparaison : déclarations concordantes quel que soit l'ordre des buteurs", () => {
  const a = { homeScore: 2, awayScore: 1, goals: [goal("HOME", "p1"), goal("HOME", "p2"), goal("AWAY", "p9")] };
  const b = { homeScore: 2, awayScore: 1, goals: [goal("AWAY", "p9"), goal("HOME", "p2"), goal("HOME", "p1")] };
  assert.equal(compareReports(a, b, strictRules), "MATCH");
});

test("comparaison : scores différents = litige", () => {
  const a = { homeScore: 2, awayScore: 1, goals: [] };
  const b = { homeScore: 1, awayScore: 1, goals: [] };
  assert.equal(compareReports(a, b, strictRules), "SCORE_MISMATCH");
  assert.equal(compareReports(a, b, { requireScorers: false, requireScorerMinutes: false }), "SCORE_MISMATCH");
});

test("comparaison : même score, buteurs différents = vérification", () => {
  const a = { homeScore: 1, awayScore: 0, goals: [goal("HOME", "p1")] };
  const b = { homeScore: 1, awayScore: 0, goals: [goal("HOME", "p2")] };
  assert.equal(compareReports(a, b, strictRules), "DETAILS_MISMATCH");
});

test("comparaison : un même buteur déclaré avec un nombre de buts différent", () => {
  const a = { homeScore: 2, awayScore: 0, goals: [goal("HOME", "p1"), goal("HOME", "p1")] };
  const b = { homeScore: 2, awayScore: 0, goals: [goal("HOME", "p1"), goal("HOME", "p2")] };
  assert.equal(compareReports(a, b, strictRules), "DETAILS_MISMATCH");
});

test("comparaison : buteurs ignorés quand le règlement ne les exige pas", () => {
  const a = { homeScore: 1, awayScore: 0, goals: [goal("HOME", "p1")] };
  const b = { homeScore: 1, awayScore: 0, goals: [goal("HOME", "p2")] };
  assert.equal(compareReports(a, b, { requireScorers: false, requireScorerMinutes: false }), "MATCH");
});

test("comparaison : minutes exigées, avec et sans tolérance", () => {
  const a = { homeScore: 1, awayScore: 0, goals: [goal("HOME", "p1", 30)] };
  const b = { homeScore: 1, awayScore: 0, goals: [goal("HOME", "p1", 31)] };
  const exact = { requireScorers: true, requireScorerMinutes: true };
  const tolerant = { requireScorers: true, requireScorerMinutes: true, minuteTolerance: 1 };
  assert.equal(compareReports(a, b, exact), "DETAILS_MISMATCH");
  assert.equal(compareReports(a, b, tolerant), "MATCH");
});

const config = (tiebreakers: string[]) => ({
  pointsWin: 3,
  pointsDraw: 1,
  pointsLoss: 0,
  tiebreakers,
});
const result = (home: string, away: string, homeScore: number, awayScore: number) => ({
  homeTeamId: home,
  awayTeamId: away,
  homeScore,
  awayScore,
});

test("classement : points, différence et forme", () => {
  const rows = computeStandings(
    ["A", "B", "C"],
    [result("A", "B", 2, 0), result("B", "C", 1, 0), result("A", "C", 1, 1)],
    config(["goal_difference", "goals_for", "head_to_head"]),
  );
  assert.deepEqual(rows.map((r) => r.teamId), ["A", "B", "C"]);
  assert.equal(rows[0].points, 4);
  assert.equal(rows[0].played, 2);
  assert.equal(rows[0].scoreFor, 3);
  assert.equal(rows[0].scoreAgainst, 1);
  assert.equal(rows[0].difference, 2);
  assert.deepEqual(rows[0].form, ["W", "D"]);
  assert.equal(rows[1].points, 3);
  assert.equal(rows[2].points, 1);
});

test("classement : barème personnalisé", () => {
  const rows = computeStandings(
    ["A", "B", "C"],
    [result("A", "B", 2, 0), result("B", "C", 1, 0), result("A", "C", 1, 1)],
    { pointsWin: 2, pointsDraw: 1, pointsLoss: 0, tiebreakers: [] },
  );
  assert.deepEqual(rows.map((r) => r.points), [3, 2, 1]);
});

test("classement : le départage suit l'ordre configuré", () => {
  const results = [
    result("A", "B", 1, 0),
    result("A", "C", 0, 0),
    result("B", "C", 5, 0),
    result("B", "D", 0, 0),
  ];
  const teams = ["A", "B", "C", "D"];
  const byDifference = computeStandings(teams, results, config(["goal_difference"]));
  assert.deepEqual(byDifference.slice(0, 2).map((r) => r.teamId), ["B", "A"]);
  const byHeadToHead = computeStandings(teams, results, config(["head_to_head"]));
  assert.deepEqual(byHeadToHead.slice(0, 2).map((r) => r.teamId), ["A", "B"]);
});

test("classement : égalité parfaite, l'ordre fourni fait foi", () => {
  const rows = computeStandings(
    ["C", "A", "B"],
    [result("A", "B", 1, 0), result("B", "C", 1, 0), result("C", "A", 1, 0)],
    config(["goal_difference", "goals_for", "head_to_head"]),
  );
  assert.deepEqual(rows.map((r) => r.teamId), ["C", "A", "B"]);
});

test("classement : les équipes inconnues sont ignorées", () => {
  const rows = computeStandings(["A", "B"], [result("A", "Z", 3, 0)], config([]));
  assert.equal(rows[0].played, 0);
  assert.equal(rows[1].played, 0);
});

test("classement : la forme ne garde que les 5 derniers matchs", () => {
  const results = Array.from({ length: 7 }, () => result("A", "B", 1, 0));
  const rows = computeStandings(["A", "B"], results, config([]));
  assert.equal(rows[0].teamId, "A");
  assert.equal(rows[0].form.length, 5);
  assert.deepEqual(rows[1].form, ["L", "L", "L", "L", "L"]);
});