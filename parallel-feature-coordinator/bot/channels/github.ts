import type { ChannelDefinition } from "@grok/agent-sdk/channels";
import {
  defaultGitHubAuth,
  githubChannel,
  type GitHubChannelState,
} from "@grok/agent-sdk/channels/github";
import { WATCHED_REPOS, watches } from "../lib/repos.js";

function wantsCoordinateComment(body: string): boolean {
  const first = body.trim().split(/\s+/, 1)[0]?.toLowerCase() ?? "";
  return first === "/feature" || first === "/coordinate";
}

const channel: ChannelDefinition<GitHubChannelState> = githubChannel({
  botName: "parallel-feature-coordinator",
  cursorAccount: {
    repos: [...WATCHED_REPOS],
    permissions: "pr-write",
  },
  onPullRequest: () => null,
  onComment: (ctx, comment) => {
    if (!watches(ctx.repository.fullName) || !wantsCoordinateComment(comment.body)) {
      return null;
    }
    const prompt = comment.body.replace(/^\/(feature|coordinate)\s*/i, "").trim();
    return {
      auth: defaultGitHubAuth(ctx),
      title: `Coordinate ${ctx.repository.fullName}#${ctx.conversation.number}`,
      message: [
        `Coordinate a parallel multi-platform feature from ${ctx.conversation.url}`,
        prompt.length > 0 ? `Feature request: ${prompt}` : "Feature request: (see thread)",
        "Decompose into Linux / macOS / Windows-or-web lanes, record the fleet plan,",
        "launch parallel cloud agents, wait for stop wakes, and report the coordinated PRs.",
        "Use the feature-split skill and the cloud__* tools.",
      ].join("\n"),
    };
  },
});

export default channel;
