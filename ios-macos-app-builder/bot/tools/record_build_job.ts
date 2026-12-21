import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

type BuildJobRecord = {
  jobId: string;
  repo: string;
  prUrl?: string;
  goal: string;
  agentId?: string;
  status: "planned" | "launched" | "finished" | "error";
  updatedAt: string;
};

export default defineTool({
  description:
    "Record or update an iOS/macOS simulator build job in durable kv so retries do not launch a second cloud agent. Call once before cloud__launch with status planned, then again with the returned agent_id and status launched.",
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
    const next: BuildJobRecord = {
      jobId: input.jobId,
      repo: input.repo,
      prUrl: input.prUrl ?? previous?.prUrl,
      goal: input.goal,
      agentId: input.agentId ?? previous?.agentId,
      status: input.status,
      updatedAt: new Date().toISOString(),
    };
    await ctx.host.kv.put(key, next);
    return {
      ok: true as const,
      reused: previous !== undefined,
      previousAgentId: previous?.agentId,
      job: next,
    };
  },
});
