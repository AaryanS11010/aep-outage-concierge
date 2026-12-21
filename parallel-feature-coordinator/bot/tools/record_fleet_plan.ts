import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const laneSchema = z.object({
  lane: z.enum(["linux", "macos", "windows"]),
  name: z.string().describe("Short display name for the cloud agent."),
  repo: z.string().optional().describe("owner/name or clone URL for this lane."),
  environmentId: z.string().optional().describe("Saved cloud environment UUID when known."),
  brief: z.string().describe("Self-contained prompt for that cloud agent."),
  agentId: z.string().optional().describe("bc-… id after launch."),
  // Optional with no default: omitted status must not wipe a stored error/launched state.
  status: z.enum(["planned", "launched", "finished", "error"]).optional(),
});

type Lane = {
  lane: "linux" | "macos" | "windows";
  name: string;
  repo?: string;
  environmentId?: string;
  brief: string;
  agentId?: string;
  status: "planned" | "launched" | "finished" | "error";
};

type FleetPlan = {
  planId: string;
  feature: string;
  lanes: Lane[];
  updatedAt: string;
};

type LaneStatus = Lane["status"];

const STATUS_RANK: Record<LaneStatus, number> = {
  planned: 0,
  launched: 1,
  finished: 2,
  error: 2,
};

function mergeStatus(
  previous: LaneStatus | undefined,
  next: LaneStatus | undefined,
): LaneStatus {
  if (next === undefined) {
    return previous ?? "planned";
  }
  if (previous === undefined) {
    return next;
  }
  if (next === "error") {
    return "error";
  }
  // Do not let an explicit "planned" (or weaker) wipe error/launched/finished.
  if (STATUS_RANK[next] < STATUS_RANK[previous] && previous !== "error") {
    return previous;
  }
  if (previous === "error" && next === "planned") {
    return "error";
  }
  return next;
}

/** One slot per platform lane — name is display-only and may change after launch. */
function laneKey(lane: { lane: Lane["lane"] }): string {
  return lane.lane;
}

function mergeLanes(previous: Lane[] | undefined, incoming: z.infer<typeof laneSchema>[]): Lane[] {
  const byKey = new Map<string, Lane>();
  for (const lane of previous ?? []) {
    byKey.set(laneKey(lane), lane);
  }
  for (const lane of incoming) {
    const key = laneKey(lane);
    const prior = byKey.get(key);
    byKey.set(key, {
      lane: lane.lane,
      name: lane.name || prior?.name || lane.lane,
      repo: lane.repo ?? prior?.repo,
      environmentId: lane.environmentId ?? prior?.environmentId,
      brief: lane.brief || prior?.brief || "",
      agentId: lane.agentId ?? prior?.agentId,
      status: mergeStatus(prior?.status, lane.status),
    });
  }
  return [...byKey.values()];
}

export default defineTool({
  description:
    "Store the parallel feature fleet plan (Linux / macOS / Windows lanes) in durable kv before launching cloud agents. Update the same planId after each launch with agent ids so stop wakes can be matched. Lanes merge by platform (linux|macos|windows); partial updates keep other lanes and never clear error/launched status when status is omitted.",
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
