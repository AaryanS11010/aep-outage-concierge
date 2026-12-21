/** GitHub repos this agent may watch and launch cloud agents against. */
export const WATCHED_REPOS: readonly string[] = [
  "AaryanS11010/personalweb",
  "AaryanS11010/job-scheduler",
  "AaryanS11010/rag-practice",
  "AaryanS11010/agent-team-gh-test",
  "AaryanS11010/agentevalos",
  "AaryanS11010/aep-outage-concierge",
  "AaryanS11010/EnergyWatch",
  "AaryanS11010/EnergyWtch",
  "AaryanS11010/fly-arena",
  "AaryanS11010/GPU_Genome",
  "AaryanS11010/internship-engine",
  "AaryanS11010/DataVisualizationBoneFracture",
  "AaryanS11010/HTTPserver",
  "AaryanS11010/bctradingbot",
  "AaryanS11010/simpleParser",
  "AaryanS11010/blockchain",
  "AaryanS11010/AISummerProject",
  "AaryanS11010/Atmospheric-Climate-modeling",
  "AaryanS11010/creditCardFraudDectection",
  "AaryanS11010/SP500-Basic-AI-model",
  "AaryanS11010/WalmartData",
  "AaryanS11010/forage-midas",
];

export const CLOUD_REPOS = WATCHED_REPOS.map((fullName) => ({
  url: `https://github.com/${fullName}`,
  startingRef: "main",
}));

export function watches(fullName: string): boolean {
  return WATCHED_REPOS.some((repo) => repo.toLowerCase() === fullName.toLowerCase());
}

/** Optional saved macOS cloud environment UUID (Apple Silicon + Xcode). */
export function macosEnvironmentIds(): string[] {
  const id = process.env.IOS_BUILDER_MACOS_ENV_ID?.trim();
  return id ? [id] : [];
}
