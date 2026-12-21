import cursorCloudAgents from "@grok/agent-sdk/extensions/cursor-cloud-agents";
import { CLOUD_REPOS, platformEnvironmentIds } from "../lib/repos.js";

const environments = platformEnvironmentIds();

export default cursorCloudAgents({
  cloud: {
    repos: CLOUD_REPOS,
    autoCreatePR: true,
  },
  ...(environments.length > 0 ? { environments } : {}),
  watchStops: true,
});
