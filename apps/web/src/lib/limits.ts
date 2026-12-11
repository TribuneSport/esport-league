export function effectiveTeamLimits(
  mode: { minTeamSize: number; maxTeamSize: number },
  competition: {
    maxPlayersPerTeam: number | null;
    maxSubstitutesPerTeam: number | null;
  },
) {
  const maxTotal = competition.maxPlayersPerTeam ?? mode.maxTeamSize;
  return {
    minTotal: Math.min(mode.minTeamSize, maxTotal),
    maxTotal,
    maxSubstitutes: competition.maxSubstitutesPerTeam,
  };
}