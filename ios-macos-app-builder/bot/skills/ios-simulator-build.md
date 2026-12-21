---
description: "Brief a macOS cloud agent to build Swift/SwiftUI for the iOS Simulator without signing, run UI tests, and capture a screen recording."
---

# iOS Simulator build (unsigned)

Use this when writing the `cloud__launch` prompt for a macOS VM.

## Environment

- Target a **macOS** cloud environment (Apple Silicon). Xcode and the iOS Simulator are preinstalled.
- If `IOS_BUILDER_MACOS_ENV_ID` is configured, pass that UUID as `environment_id`.
- Simulator builds: set `CODE_SIGNING_ALLOWED=NO`. No Apple Developer account required.

## Commands to include in the brief

Ask the worker to adapt names from the repo, then roughly:

```bash
xcrun simctl list devices available
xcrun simctl boot "iPhone 17" || true
xcodebuild -scheme <Scheme> \
  -destination 'platform=iOS Simulator,name=iPhone 17' \
  -derivedDataPath build \
  CODE_SIGNING_ALLOWED=NO \
  build test
```

If the project uses a workspace / CocoaPods, use `-workspace` and run `pod install` first when needed.

Install and launch:

```bash
xcrun simctl install booted build/Build/Products/Debug-iphonesimulator/<App>.app
xcrun simctl launch booted <bundle.id>
```

## Evidence

- Save screenshots and screen recordings under `/opt/cursor/artifacts`.
- Open or update a PR (`autoCreatePR` is on). Mention test results in the PR body.
- End the run with a short report: scheme, simulator, test summary, artifact paths, PR URL.
