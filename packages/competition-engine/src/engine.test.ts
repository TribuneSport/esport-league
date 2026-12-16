import { test } from "node:test";
import assert from "node:assert/strict";
import { compareReports, computeStandings, drawRandomOrder, generateKnockoutBracket, generateRoundRobin, knockoutRoundName, seedOrder, shuffle } from "./index.ts";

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

test("tableau : ordre des têtes de série", () => {
  assert.deepEqual(seedOrder(2), [1, 2]);
  assert.deepEqual(seedOrder(4), [1, 4, 2, 3]);
  assert.deepEqual(seedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
});

test("tableau : noms des tours", () => {
  assert.equal(knockoutRoundName(3, 3), "Finale");
  assert.equal(knockoutRoundName(2, 3), "Demi-finales");
  assert.equal(knockoutRoundName(1, 3), "Quarts de finale");
  assert.equal(knockoutRoundName(1, 4), "Huitièmes de finale");
  assert.equal(knockoutRoundName(1, 5), "Seizièmes de finale");
  assert.equal(knockoutRoundName(1, 6), "Tour 1");
});

test("tableau : 2 et 4 équipes", () => {
  const two = generateKnockoutBracket(["A", "B"]);
  assert.equal(two.length, 1);
  assert.deepEqual([two[0].home, two[0].away, two[0].bye, two[0].nextRound], ["A", "B", false, null]);

  const four = generateKnockoutBracket(["A", "B", "C", "D"]);
  assert.equal(four.length, 3);
  assert.deepEqual([four[0].home, four[0].away], ["A", "D"]);
  assert.deepEqual([four[1].home, four[1].away], ["B", "C"]);
  assert.equal(four[2].round, 2);
});

test("tableau : exemptions pour 5 équipes", () => {
  const bracket = generateKnockoutBracket(["A", "B", "C", "D", "E"]);
  const first = bracket.filter((m) => m.round === 1);
  assert.equal(first.length, 4);
  assert.equal(first.filter((m) => m.bye).length, 3);
  assert.equal(bracket.filter((m) => !m.bye).length, 4);
  const exempt = first.filter((m) => m.bye).map((m) => m.home ?? m.away).sort();
  assert.deepEqual(exempt, ["A", "B", "C"]);
});

test("tableau : propriétés pour 2 à 64 équipes", () => {
  for (let n = 2; n <= 64; n++) {
    const teams = Array.from({ length: n }, (_, i) => `T${i + 1}`);
    const bracket = generateKnockoutBracket(teams);
    assert.equal(bracket.filter((m) => !m.bye).length, n - 1, `matchs réels pour n=${n}`);

    const first = bracket.filter((m) => m.round === 1);
    const seen = first.flatMap((m) => [m.home, m.away]).filter((x) => x !== null);
    assert.equal(seen.length, n);
    assert.equal(new Set(seen).size, n);
    assert.ok(first.every((m) => m.home !== null || m.away !== null));

    const rounds = Math.max(...bracket.map((m) => m.round));
    for (const m of bracket) {
      if (m.round === rounds) {
        assert.equal(m.nextRound, null);
        continue;
      }
      assert.equal(m.nextRound, m.round + 1);
      assert.equal(m.nextPosition, Math.floor(m.position / 2));
      assert.equal(m.nextSlot, m.position % 2 === 0 ? "HOME" : "AWAY");
    }
    for (let r = 2; r <= rounds; r++) {
      for (const m of bracket.filter((x) => x.round === r)) {
        const feeders = bracket.filter((x) => x.nextRound === r && x.nextPosition === m.position);
        assert.equal(feeders.length, 2);
        assert.deepEqual(feeders.map((f) => f.nextSlot).sort(), ["AWAY", "HOME"]);
      }
    }
  }
});

test("tableau : erreurs", () => {
  assert.throws(() => generateKnockoutBracket(["A"]));
  assert.throws(() => generateKnockoutBracket([]));
  assert.throws(() => generateKnockoutBracket(["A", "A", "B"]));
});