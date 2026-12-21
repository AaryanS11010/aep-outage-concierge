import { defineArtifacts } from "@grok/agent-sdk/artifacts";
import * as z from "zod/v4";

export default defineArtifacts({
  kinds: {
    "simulator-recording": {
      description: "Screen recording of the iOS Simulator or macOS app under test.",
      schema: z.object({
        agentId: z.string().optional(),
        prUrl: z.string().optional(),
        viewerUrl: z.string().optional(),
      }),
    },
    "simulator-screenshot": {
      description: "Screenshot evidence from a simulator or macOS UI run.",
      schema: z.object({
        agentId: z.string().optional(),
        prUrl: z.string().optional(),
        viewerUrl: z.string().optional(),
      }),
    },
    "ios-build-pr": {
      description: "Pull request produced or updated by a simulator build job.",
      schema: z.object({
        url: z.string(),
        jobId: z.string().optional(),
      }),
    },
  },
  agentTool: true,
});
