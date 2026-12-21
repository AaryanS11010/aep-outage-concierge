import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Records a planned iOS build job before launching a cloud agent.",
  async test(t) {
    await t.send(
      [
        "A user asked for an iOS simulator build on AaryanS11010/agentevalos.",
        "Call record_build_job once with jobId 11111111-1111-4111-8111-111111111111,",
        'repo AaryanS11010/agentevalos, goal "unsigned simulator smoke", status planned.',
        "Do not launch a cloud agent in this eval.",
      ].join(" "),
    );
    t.succeeded();
    t.calledTool("record_build_job");
  },
});
