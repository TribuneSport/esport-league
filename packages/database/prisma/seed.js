const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const POINTS = { win: 3, draw: 1, loss: 0 };
const NO_SCORERS = { requireScorers: false, requireScorerMinutes: false };

const PC = "PC";
const PS = "PlayStation";
const XB = "Xbox";
const SW = "Switch";
const MO = "Mobile";

const m = (slug, name, minTeamSize, maxTeamSize, description) => ({
  slug,
  name,
  minTeamSize,
  maxTeamSize,
  description,
});

const footballRules = (tracked, requireScorers = false) => ({
  "ranking.points": POINTS,
  "ranking.tiebreakers": ["goal_difference", "goals_for", "head_to_head"],
  "result.validation": { requireScorers, requireScorerMinutes: false },
  "stats.tracked": tracked,
  "match.formats": ["single_match", "home_away"],
});

const pointsRules = (tracked) => ({
  "ranking.points": POINTS,
  "ranking.tiebreakers": ["score_difference", "score_for", "head_to_head"],
  "result.validation": NO_SCORERS,
  "stats.tracked": tracked,
  "match.formats": ["single_match", "home_away"],
});

const seriesRules = (tracked = ["kills", "deaths", "assists"]) => ({
  "ranking.points": POINTS,
  "ranking.tiebreakers": ["map_difference", "head_to_head"],
  "result.validation": NO_SCORERS,
  "stats.tracked": tracked,
  "match.formats": ["bo1", "bo3", "bo5"],
});

const duelRules = () => ({
  "ranking.points": POINTS,
  "ranking.tiebreakers": ["game_difference", "head_to_head"],
  "result.validation": NO_SCORERS,
  "stats.tracked": ["games_won"],
  "match.formats": ["bo1", "bo3", "bo5", "bo7"],
});

const solo = (label = "Solo (1 contre 1)") => m("solo", label, 1, 1, "Un joueur contre un joueur");
const standard = (n) => m("standard", `Standard ${n} contre ${n}`, n, n);

const games = [
  // ----- Football et sport -----
  {
    slug: "fc-27", name: "EA Sports FC 27", category: "Football", accentColor: "#22c55e",
    platforms: [PS, XB, PC],
    modes: [
      m("solo", "Solo (1 contre 1)", 1, 1, "Un joueur contre un joueur"),
      m("duo-classic", "2 contre 2 Classic", 2, 2, "Deux joueurs par équipe"),
      m("clubs", "Championnat Clubs (jusqu'à 11 joueurs)", 5, 11, "Équipes de clubs, jusqu'à 11 joueurs"),
    ],
    rules: footballRules(["goals", "assists", "yellow_cards", "red_cards"], true),
  },
  {
    slug: "efootball", name: "eFootball", category: "Football", accentColor: "#16a34a",
    platforms: [PS, XB, PC, MO], modes: [solo()],
    rules: footballRules(["goals", "assists"], false),
  },
  {
    slug: "rocket-league", name: "Rocket League", category: "Sport", accentColor: "#38bdf8",
    platforms: [PS, XB, SW, PC],
    modes: [
      m("duel", "Duel 1 contre 1", 1, 1),
      m("duo", "Duo 2 contre 2", 2, 2),
      m("standard", "Standard 3 contre 3", 3, 3),
    ],
    rules: footballRules(["goals", "assists", "saves", "shots"], false),
  },
  {
    slug: "nba-2k", name: "NBA 2K", category: "Basket-ball", accentColor: "#f97316",
    platforms: [PS, XB, PC],
    modes: [solo(), m("pro-am", "Pro-Am 5 contre 5", 5, 5)],
    rules: pointsRules(["points", "rebounds", "assists"]),
  },
  {
    slug: "madden-nfl", name: "Madden NFL", category: "Football américain", accentColor: "#1d4ed8",
    platforms: [PS, XB, PC], modes: [solo()],
    rules: pointsRules(["points", "touchdowns"]),
  },

  // ----- FPS -----
  { slug: "valorant", name: "Valorant", category: "FPS tactique", accentColor: "#ef4444", platforms: [PC], modes: [standard(5)], rules: seriesRules() },
  {
    slug: "cs2", name: "Counter-Strike 2", category: "FPS tactique", accentColor: "#eab308", platforms: [PC],
    modes: [standard(5), m("wingman", "Wingman 2 contre 2", 2, 2)], rules: seriesRules(),
  },
  { slug: "call-of-duty", name: "Call of Duty", category: "FPS", accentColor: "#84cc16", platforms: [PC, PS, XB], modes: [standard(4)], rules: seriesRules() },
  { slug: "cod-mobile", name: "Call of Duty: Mobile", category: "FPS", accentColor: "#65a30d", platforms: [MO], modes: [standard(5)], rules: seriesRules() },
  { slug: "overwatch-2", name: "Overwatch 2", category: "FPS héros", accentColor: "#f59e0b", platforms: [PC, PS, XB, SW], modes: [standard(5)], rules: seriesRules() },
  { slug: "rainbow-six-siege", name: "Rainbow Six Siege", category: "FPS tactique", accentColor: "#94a3b8", platforms: [PC, PS, XB], modes: [standard(5)], rules: seriesRules() },
  { slug: "marvel-rivals", name: "Marvel Rivals", category: "FPS héros", accentColor: "#a855f7", platforms: [PC, PS, XB], modes: [standard(6)], rules: seriesRules() },
  { slug: "standoff-2", name: "Standoff 2", category: "FPS", accentColor: "#fb7185", platforms: [MO], modes: [standard(5)], rules: seriesRules() },

  // ----- MOBA et stratégie -----
  { slug: "league-of-legends", name: "League of Legends", category: "MOBA", accentColor: "#c8aa6e", platforms: [PC], modes: [standard(5)], rules: seriesRules() },
  { slug: "wild-rift", name: "League of Legends: Wild Rift", category: "MOBA", accentColor: "#06b6d4", platforms: [MO], modes: [standard(5)], rules: seriesRules() },
  { slug: "dota-2", name: "Dota 2", category: "MOBA", accentColor: "#dc2626", platforms: [PC], modes: [standard(5)], rules: seriesRules() },
  { slug: "mobile-legends", name: "Mobile Legends: Bang Bang", category: "MOBA", accentColor: "#7c3aed", platforms: [MO], modes: [standard(5)], rules: seriesRules() },
  { slug: "honor-of-kings", name: "Honor of Kings", category: "MOBA", accentColor: "#f43f5e", platforms: [MO], modes: [standard(5)], rules: seriesRules() },
  { slug: "pokemon-unite", name: "Pokémon UNITE", category: "MOBA", accentColor: "#fbbf24", platforms: [SW, MO], modes: [standard(5)], rules: seriesRules() },
  { slug: "starcraft-2", name: "StarCraft II", category: "Stratégie", accentColor: "#2563eb", platforms: [PC], modes: [solo()], rules: duelRules() },
  {
    slug: "age-of-empires", name: "Age of Empires", category: "Stratégie", accentColor: "#b45309", platforms: [PC],
    modes: [solo(), m("duo", "Duo 2 contre 2", 2, 2), m("equipe", "Équipe 4 contre 4", 4, 4)],
    rules: duelRules(),
  },

  // ----- Combat -----
  { slug: "street-fighter-6", name: "Street Fighter 6", category: "Combat", accentColor: "#f97316", platforms: [PC, PS, XB], modes: [solo()], rules: duelRules() },
  { slug: "tekken-8", name: "Tekken 8", category: "Combat", accentColor: "#ef4444", platforms: [PC, PS, XB], modes: [solo()], rules: duelRules() },
  { slug: "mortal-kombat", name: "Mortal Kombat", category: "Combat", accentColor: "#b91c1c", platforms: [PC, PS, XB, SW], modes: [solo()], rules: duelRules() },
  {
    slug: "smash-ultimate", name: "Super Smash Bros. Ultimate", category: "Combat", accentColor: "#fb7185", platforms: [SW],
    modes: [solo(), m("duo", "Duo 2 contre 2", 2, 2)], rules: duelRules(),
  },
  { slug: "guilty-gear-strive", name: "Guilty Gear -Strive-", category: "Combat", accentColor: "#e11d48", platforms: [PC, PS, XB], modes: [solo()], rules: duelRules() },

  // ----- Cartes et réflexion -----
  {
    slug: "clash-royale", name: "Clash Royale", category: "Cartes et stratégie", accentColor: "#3b82f6", platforms: [MO],
    modes: [solo(), m("duo", "Duo 2 contre 2", 2, 2)], rules: duelRules(),
  },
  { slug: "hearthstone", name: "Hearthstone", category: "Cartes et stratégie", accentColor: "#f59e0b", platforms: [PC, MO], modes: [solo()], rules: duelRules() },
  { slug: "yugioh-master-duel", name: "Yu-Gi-Oh! Master Duel", category: "Cartes et stratégie", accentColor: "#7c3aed", platforms: [PC, PS, XB, SW, MO], modes: [solo()], rules: duelRules() },
  { slug: "mtg-arena", name: "Magic: The Gathering Arena", category: "Cartes et stratégie", accentColor: "#0ea5e9", platforms: [PC, MO], modes: [solo()], rules: duelRules() },
  { slug: "chess", name: "Échecs", category: "Réflexion", accentColor: "#a3a3a3", platforms: [PC, MO], modes: [solo()], rules: duelRules() },

  // ----- Mobile et autres -----
  { slug: "brawl-stars", name: "Brawl Stars", category: "Mobile", accentColor: "#facc15", platforms: [MO], modes: [standard(3)], rules: seriesRules(["wins"]) },
  { slug: "splatoon-3", name: "Splatoon 3", category: "Tir en équipe", accentColor: "#d946ef", platforms: [SW], modes: [standard(4)], rules: seriesRules(["wins"]) },

  // ----- Jeu libre -----
  {
    slug: "autre-jeu", name: "Autre jeu (personnalisé)", category: "Autre", accentColor: "#94a3b8",
    platforms: [PC, PS, XB, SW, MO],
    modes: [
      solo(),
      m("equipe-2", "Équipe de 2", 2, 2),
      m("equipe-3", "Équipe de 3", 3, 3),
      m("equipe-4", "Équipe de 4", 4, 4),
      m("equipe-5", "Équipe de 5", 5, 5),
    ],
    rules: seriesRules(["wins"]),
  },
];

async function main() {
  for (const g of games) {
    const game = await prisma.game.upsert({
      where: { slug: g.slug },
      update: {
        name: g.name,
        category: g.category,
        accentColor: g.accentColor,
        platforms: g.platforms,
        isActive: true,
      },
      create: {
        slug: g.slug,
        name: g.name,
        category: g.category,
        accentColor: g.accentColor,
        platforms: g.platforms,
      },
    });

    let order = 0;
    for (const mode of g.modes) {
      order += 1;
      const data = {
        name: mode.name,
        description: mode.description ?? null,
        minTeamSize: mode.minTeamSize,
        maxTeamSize: mode.maxTeamSize,
        sortOrder: order,
      };
      await prisma.gameMode.upsert({
        where: { gameId_slug: { gameId: game.id, slug: mode.slug } },
        update: data,
        create: { gameId: game.id, slug: mode.slug, ...data },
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