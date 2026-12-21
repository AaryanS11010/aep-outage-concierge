import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const laneSchema = z.object({
  lane: z.enum(["linux", "macos", "windows"]),
  name: z.string().describe("Short display name for the cloud agent."),
  repo: z.string().optional().describe("owner/name or clone URL for this lane."),
  environmentId: z.string().optional().describe("Saved cloud environment UUID when known."),
  brief: z.string().describe("Self-contained prompt for that cloud agent."),
  agentId: z.string().optional().describe("bc-… id after launch."),
  status: z.enum(["planned", "launched", "finished", "error"]).default("planned"),
});

type FleetPlan = {
  planId: string;
  feature: string;
  lanes: z.infer<typeof laneSchema>[];
  updatedAt: string;
};

export default defineTool({
  description:
    "Store the parallel feature fleet plan (Linux / macOS / Windows lanes) in durable kv before launching cloud agents. Update the same planId after each launch with agent ids so stop wakes can be matched.",
  execution: "server",
  effect: "idempotent",
  inputSchema: z.object({
    planId: z.string().min(8).describe("Stable id for this feature request. Prefer a UUID."),
    feature: z.string().describe("The original user feature request."),
    lanes: z.array(laneSchema).min(1).max(8),
  }),
  async execute(input, ctx) {
    const key = `${ctx.session.id}:fleet-plan:${input.planId}`;
    const previous = (await ctx.host.kv.get(key)) as FleetPlan | undefined;
    const next: FleetPlan = {
      planId: input.planId,
      feature: input.feature,
      lanes: input.lanes,
      updatedAt: new Date().toISOString(),
    };
    await ctx.host.kv.put(key, next);
    return {
      ok: true as const,
      reused: previous !== undefined,
      previousLaneCount: previous?.lanes.length ?? 0,
      plan: next,
    };
  },
});
