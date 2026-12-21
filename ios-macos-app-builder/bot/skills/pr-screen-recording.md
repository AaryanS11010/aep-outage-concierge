---
description: "After a macOS cloud agent stops, collect screen recordings/screenshots and attach durable viewer links on the GitHub PR."
---

# Attach screen recordings to a PR

1. Call `cloud__get` for the agent id from the stop wake.
2. Call `cloud__artifacts` with that `agent_id`.
3. Prefer each artifact’s **`viewerUrl`** in PR comments and your reply. Do not paste short-lived download URLs.
4. Optionally `cloud__download_artifact` with `save_to_artifacts: true` and kind `simulator-recording` or `simulator-screenshot` when you need a durable copy in this agent’s artifact store.
5. If the worker already commented on the PR, verify the comment includes viewer links; if not, `cloud__reply` asking it to post them, or summarize the links yourself in chat for the user to paste.

## Comment shape

```markdown
### Simulator evidence
- Recording: <viewerUrl>
- Screenshot: <viewerUrl>
- Tests: <pass/fail summary>
```
