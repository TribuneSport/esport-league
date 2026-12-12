import { test } from "node:test";
import assert from "node:assert/strict";
import { drawRandomOrder, generateRoundRobin, shuffle } from "./index.ts";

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