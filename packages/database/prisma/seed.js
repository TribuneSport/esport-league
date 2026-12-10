const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const pointsStandard = { win: 3, draw: 1, loss: 0 };

const games = [
  {
    slug: "fc-27",
    name: "EA Sports FC 27",
    category: "Football",
    playersPerTeam: 1,
    rules: {
      "ranking.points": pointsStandard,
      "ranking.tiebreakers": ["goal_difference", "goals_for", "head_to_head"],
      "result.validation": { requireScorers: true, requireScorerMinutes: false },
      "stats.tracked": ["goals", "assists", "yellow_cards", "red_cards"],
      "match.formats": ["single_match", "home_away"],
    },
  },
  {
    slug: "rocket-league",
    name: "Rocket League",
    category: "Sport",
    playersPerTeam: 3,
    rules: {
      "ranking.points": pointsStandard,
      "ranking.tiebreakers": ["goal_difference", "goals_for", "head_to_head"],
      "result.validation": { requireScorers: false, requireScorerMinutes: false },
      "stats.tracked": ["goals", "assists", "saves", "shots"],
      "match.formats": ["bo3", "bo5", "bo7"],
    },
  },
  {
    slug: "valorant",
    name: "Valorant",
    category: "FPS tactique",
    playersPerTeam: 5,
    rules: {
      "ranking.points": pointsStandard,
      "ranking.tiebreakers": ["round_difference", "head_to_head"],
      "result.validation": { requireScorers: false, requireScorerMinutes: false },
      "stats.tracked": ["kills", "deaths", "assists"],
      "match.formats": ["bo1", "bo3", "bo5"],
    },
  },
  {
    slug: "call-of-duty",
    name: "Call of Duty",
    category: "FPS",
    playersPerTeam: 4,
    rules: {
      "ranking.points": pointsStandard,
      "ranking.tiebreakers": ["map_difference", "head_to_head"],
      "result.validation": { requireScorers: false, requireScorerMinutes: false },
      "stats.tracked": ["kills", "deaths", "assists"],
      "match.formats": ["bo3", "bo5"],
    },
  },
  {
    slug: "league-of-legends",
    name: "League of Legends",
    category: "MOBA",
    playersPerTeam: 5,
    rules: {
      "ranking.points": pointsStandard,
      "ranking.tiebreakers": ["game_difference", "head_to_head"],
      "result.validation": { requireScorers: false, requireScorerMinutes: false },
      "stats.tracked": ["kills", "deaths", "assists"],
      "match.formats": ["bo1", "bo3", "bo5"],
    },
  },
];

async function main() {
  for (const g of games) {
    const game = await prisma.game.upsert({
      where: { slug: g.slug },
      update: { name: g.name, category: g.category, playersPerTeam: g.playersPerTeam, isActive: true },
      create: { slug: g.slug, name: g.name, category: g.category, playersPerTeam: g.playersPerTeam },
    });
    for (const [key, value] of Object.entries(g.rules)) {
      await prisma.gameRule.upsert({
        where: { gameId_key: { gameId: game.id, key } },
        update: { value },
        create: { gameId: game.id, key, value },
      });
    }
    console.log("OK : " + game.name);
  }
  const nbGames = await prisma.game.count();
  const nbRules = await prisma.gameRule.count();
  console.log("Jeux : " + nbGames + " / Règles : " + nbRules);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());