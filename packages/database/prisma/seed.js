const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const pointsStandard = { win: 3, draw: 1, loss: 0 };

const games = [
  {
    slug: "fc-27",
    name: "EA Sports FC 27",
    category: "Football",
    modes: [
      {
        slug: "solo",
        name: "Solo (1 contre 1)",
        description: "Un joueur contre un joueur",
        minTeamSize: 1,
        maxTeamSize: 1,
      },
      {
        slug: "duo-classic",
        name: "2 contre 2 Classic",
        description: "Deux joueurs par équipe",
        minTeamSize: 2,
        maxTeamSize: 2,
      },
      {
        slug: "clubs",
        name: "Championnat Clubs (jusqu'à 11 joueurs)",
        description: "Équipes de clubs, jusqu'à 11 joueurs",
        minTeamSize: 5,
        maxTeamSize: 11,
      },
    ],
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
    modes: [
      { slug: "standard", name: "Standard 3 contre 3", minTeamSize: 3, maxTeamSize: 3 },
    ],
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
    modes: [
      { slug: "standard", name: "Standard 5 contre 5", minTeamSize: 5, maxTeamSize: 5 },
    ],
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
    modes: [
      { slug: "standard", name: "Standard 4 contre 4", minTeamSize: 4, maxTeamSize: 4 },
    ],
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
    modes: [
      { slug: "standard", name: "Standard 5 contre 5", minTeamSize: 5, maxTeamSize: 5 },
    ],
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
      update: { name: g.name, category: g.category, isActive: true },
      create: { slug: g.slug, name: g.name, category: g.category },
    });

    let order = 0;
    for (const m of g.modes) {
      order += 1;
      await prisma.gameMode.upsert({
        where: { gameId_slug: { gameId: game.id, slug: m.slug } },
        update: {
          name: m.name,
          description: m.description ?? null,
          minTeamSize: m.minTeamSize,
          maxTeamSize: m.maxTeamSize,
          sortOrder: order,
        },
        create: {
          gameId: game.id,
          slug: m.slug,
          name: m.name,
          description: m.description ?? null,
          minTeamSize: m.minTeamSize,
          maxTeamSize: m.maxTeamSize,
          sortOrder: order,
        },
      });
    }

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
  const nbModes = await prisma.gameMode.count();
  const nbRules = await prisma.gameRule.count();
  console.log("Jeux : " + nbGames + " / Modes : " + nbModes + " / Règles : " + nbRules);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());