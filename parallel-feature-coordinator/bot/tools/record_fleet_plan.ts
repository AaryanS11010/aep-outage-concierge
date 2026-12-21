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

type Lane = z.infer<typeof laneSchema>;

type FleetPlan = {
  planId: string;
  feature: string;
  lanes: Lane[];
  updatedAt: string;
};

type LaneStatus = Lane["status"];

const STATUS_RANK: Record<Exclude<LaneStatus, undefined>, number> = {
  planned: 0,
  launched: 1,
  finished: 2,
  error: 2,
};

function mergeStatus(
  previous: LaneStatus | undefined,
  next: LaneStatus | undefined,
): LaneStatus {
  const incoming = next ?? "planned";
  if (previous === undefined) {
    return incoming;
  }
  if (incoming === "error") {
    return "error";
  }
  if (STATUS_RANK[incoming] < STATUS_RANK[previous] && previous !== "error") {
    return previous;
  }
  return incoming;
}

function laneKey(lane: Lane): string {
  return `${lane.lane}:${lane.name}`;
}

function mergeLanes(previous: Lane[] | undefined, incoming: Lane[]): Lane[] {
  const byKey = new Map<string, Lane>();
  for (const lane of previous ?? []) {
    byKey.set(laneKey(lane), lane);
  }
  for (const lane of incoming) {
    const key = laneKey(lane);
    const prior = byKey.get(key);
    byKey.set(key, {
      lane: lane.lane,
      name: lane.name,
      repo: lane.repo ?? prior?.repo,
      environmentId: lane.environmentId ?? prior?.environmentId,
      brief: lane.brief || prior?.brief || "",
      agentId: lane.agentId ?? prior?.agentId,
      status: mergeStatus(prior?.status, lane.status),
    });
  }
  // Keep prior lanes that were omitted from this update so agent ids are not dropped.
  return [...byKey.values()];
}

export default defineTool({
  description:
    "Store the parallel feature fleet plan (Linux / macOS / Windows lanes) in durable kv before launching cloud agents. Update the same planId after each launch with agent ids so stop wakes can be matched. Partial updates merge into the stored plan and never drop other lanes' agent ids.",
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
      feature: input.feature || previous?.feature || "",
      lanes: mergeLanes(previous?.lanes, input.lanes),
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
