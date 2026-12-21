import type { ChannelDefinition } from "@grok/agent-sdk/channels";
import {
  defaultGitHubAuth,
  githubChannel,
  type GitHubChannelState,
} from "@grok/agent-sdk/channels/github";
import { WATCHED_REPOS, watches } from "../lib/repos.js";

const BUILD_LABEL = "ios-build";

function wantsBuildComment(body: string): boolean {
  const first = body.trim().split(/\s+/, 1)[0]?.toLowerCase() ?? "";
  return first === "/ios-build";
}

const channel: ChannelDefinition<GitHubChannelState> = githubChannel({
  botName: "ios-macos-app-builder",
  cursorAccount: {
    repos: [...WATCHED_REPOS],
    permissions: "pr-write",
  },
  onPullRequest: (ctx, pr) => {
    if (!watches(ctx.repository.fullName) || pr.merged) {
      return null;
    }
    // Drafts are allowed: simulator builds do not need a review-ready PR.
    if (pr.action !== "labeled" || pr.label?.name !== BUILD_LABEL) {
      return null;
    }
    return {
      auth: defaultGitHubAuth(ctx),
      title: `iOS build ${ctx.repository.fullName}#${pr.number}`,
      message: [
        `PR labeled \`${BUILD_LABEL}\`: ${pr.url}`,
        pr.draft ? "PR is still a draft; continue with an unsigned simulator build anyway." : "",
        "Launch a macOS cloud agent to build for the iOS Simulator (no signing),",
        "run UI tests when present, record the simulator, and attach evidence to this PR.",
        "Use the ios-simulator-build and pr-screen-recording skills.",
      ]
        .filter(Boolean)
        .join("\n"),
    };
  },
  onComment: (ctx, comment) => {
    if (ctx.conversation.kind !== "pull_request") {
      return null;
    }
    if (!watches(ctx.repository.fullName) || !wantsBuildComment(comment.body)) {
      return null;
    }
    return {
      auth: defaultGitHubAuth(ctx),
      title: `iOS build ${ctx.repository.fullName}#${ctx.conversation.number}`,
      message: [
        `User requested /ios-build on ${ctx.conversation.url}`,
        comment.body.trim(),
        "Launch a macOS cloud agent for unsigned simulator build + UI tests + screen recording,",
        "then attach durable artifact viewer links on this PR.",
      ].join("\n"),
    };
  },
});

export default channel;
