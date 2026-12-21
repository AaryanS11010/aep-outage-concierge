---
description: "Split one product feature into Linux, macOS, and Windows/web cloud-agent briefs and launch them in parallel."
---

# Parallel feature split

## Lanes

| Lane | Typical work | Machine |
| --- | --- | --- |
| `linux` | Backend API, services, shared libs, Android non-emulator | Ubuntu cloud env (`COORDINATOR_LINUX_ENV_ID` when set) |
| `macos` | iOS / SwiftUI / Xcode / Simulator | macOS cloud env (`COORDINATOR_MACOS_ENV_ID` when set) |
| `windows` | Windows app, Web frontend, Electron, Playwright | Windows or Linux web env (`COORDINATOR_WINDOWS_ENV_ID` when set) |

Omit a lane when the request has no work there. Prefer fewer precise lanes over empty ones.

## Brief template (each `cloud__launch` prompt)

- Goal and acceptance checks (tests to run)
- Repo / PR / branch constraints and files to leave alone
- Platform-specific notes (e.g. macOS: unsigned simulator; web: which package manager)
- “Open a PR” and end with a structured report (PR URL, tests, remaining risks)

## Coordination

1. `record_fleet_plan` before launches.
2. Launch independent lanes together; do not wait for one before starting another.
3. On stop wakes, gather PRs; only `cloud__reply` when a lane must align with another lane’s contract (shared API shape, feature flag name).
4. Final user message lists every PR and any blocked lane.
