import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Records a multi-lane fleet plan before launching workers.",
  async test(t) {
    await t.send(
      [
        'Feature request: "add Express Checkout" across API, iOS, and web.',
        "Call record_fleet_plan once with planId 22222222-2222-4222-8222-222222222222,",
        "feature exactly that request, and three lanes linux/macos/windows with short briefs.",
        "Do not launch cloud agents in this eval.",
      ].join(" "),
    );
    t.succeeded();
    t.calledTool("record_fleet_plan");
  },
});
