import { defineArtifacts } from "@grok/agent-sdk/artifacts";
import * as z from "zod/v4";

export default defineArtifacts({
  kinds: {
    "fleet-plan": {
      description: "Recorded multi-platform feature split for a coordination run.",
      schema: z.object({
        planId: z.string(),
        feature: z.string(),
      }),
    },
    "coordinated-pr": {
      description: "A pull request produced by one lane of a parallel feature fleet.",
      schema: z.object({
        url: z.string(),
        lane: z.enum(["linux", "macos", "windows"]),
        agentId: z.string().optional(),
      }),
    },
  },
  agentTool: true,
});
