import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

type BuildStatus = "planned" | "launched" | "finished" | "error";

type BuildJobRecord = {
  jobId: string;
  repo: string;
  prUrl?: string;
  goal: string;
  agentId?: string;
  status: BuildStatus;
  updatedAt: string;
};

const STATUS_RANK: Record<BuildStatus, number> = {
  planned: 0,
  launched: 1,
  finished: 2,
  error: 2,
};

function mergeStatus(previous: BuildStatus | undefined, next: BuildStatus): BuildStatus {
  if (previous === undefined) {
    return next;
  }
  // Never regress launched/finished back to planned on a retry of the first call.
  // Allow error to overwrite any prior status, and finished/launched to advance.
  if (next === "error") {
    return "error";
  }
  if (STATUS_RANK[next] < STATUS_RANK[previous] && previous !== "error") {
    return previous;
  }
  return next;
}

export default defineTool({
  description:
    "Record or update an iOS/macOS simulator build job in durable kv so retries do not launch a second cloud agent. Call once before cloud__launch with status planned, then again with the returned agent_id and status launched. Replaying planned after a launch keeps the existing agentId and launched/finished status.",
  execution: "server",
  effect: "idempotent",
  inputSchema: z.object({
    jobId: z
      .string()
      .min(8)
      .describe("Stable id for this build request (reuse on retry). Prefer a UUID."),
    repo: z.string().describe("owner/name of the repository being built."),
    prUrl: z.string().optional().describe("Pull request URL when building against a PR."),
    goal: z.string().describe("Short description of the build/test/recording goal."),
    agentId: z.string().optional().describe("bc-… id returned by cloud__launch."),
    status: z.enum(["planned", "launched", "finished", "error"]),
  }),
  async execute(input, ctx) {
    const key = `${ctx.session.id}:ios-build:${input.jobId}`;
    const previous = (await ctx.host.kv.get(key)) as BuildJobRecord | undefined;
    const status = mergeStatus(previous?.status, input.status);
    const next: BuildJobRecord = {
      jobId: input.jobId,
      repo: input.repo,
      prUrl: input.prUrl ?? previous?.prUrl,
      goal: input.goal,
      agentId: input.agentId ?? previous?.agentId,
      status,
      updatedAt: new Date().toISOString(),
    };
    await ctx.host.kv.put(key, next);
    return {
      ok: true as const,
      reused: previous !== undefined,
      statusPreserved: previous !== undefined && status !== input.status,
      previousAgentId: previous?.agentId,
      alreadyLaunched: Boolean(previous?.agentId) && status !== "planned",
      job: next,
    };
  },
});
