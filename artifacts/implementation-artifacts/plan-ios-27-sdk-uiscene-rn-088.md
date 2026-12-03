---
title: 'iOS 27 SDK readiness: UIScene life cycle on React Native 0.88, Xcode 27 runner'
type: 'technical'
ticket: ''
created: '2026-12-02'
status: 'in-progress'
route: 'full'
review: 'owner instruction 2026-12-02 ("do the changes, check GitHub Actions, do not break anything")'
lenses_ran: ['fresh-context code review']
baseline_revision: '3447fa0'
---

## Intent

**Problem:** App Store Connect rejected nothing yet, but build 10411 (1.4.11) came
back with **ITMS-90725**: from **April 2027** iOS uploads must be built with the
**iOS 27 SDK**. The SDK is chosen by the CI runner image. Worse, the iOS 27 SDK
makes the **UIScene life cycle mandatory** — an app with no scene manifest and a
window created in `AppDelegate` is terminated at launch (SIGTRAP,
`___UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption_block_invoke`).
RN 0.87 has no scene support; 0.88 is the first release with it.

**Approach:** Upgrade to React Native 0.88.1 and adopt UIScene in the native
project, keeping the shipping runner on `macos-26` until a simulator launch on
iOS 27 proves the app starts. Only then flip the release workflow to `xcode-27`.

## What changed (fenzit-app)

| Area | Change |
|---|---|
| JS deps | `react-native` 0.87.1 → **0.88.1**, `react` 19.2.3 → **19.3.0**, `@react-native/*` → 0.88.1, `react-native-screens` → 4.30.1 (iOS/Duo fixes) |
| iOS entry | new `SceneDelegate.swift` (subclass of `RCTDefaultReactNativeFactoryDelegate`, conforms to `UIWindowSceneDelegate`) owns the window and calls `startReactNative(withModuleName:in:connectionOptions:)` |
| iOS startup | `AppDelegate` keeps Firebase + Google Maps init (must run before the factory); BootSplash moves to `customizeRootView` (RN 0.88 renamed `customize`) |
| Info.plist | `UIApplicationSceneManifest` added, `UIApplicationSupportsMultipleScenes = false` (RN 0.88 supports one scene) |
| Xcode project | `SceneDelegate.swift` added to file refs, group and Sources phase |
| Pods | stale 0.87 `Podfile.lock` dropped; regenerated lock to be committed from a green run |
| CI | new `ios-sdk-verify.yml`: builds the Release simulator app, boots an iOS 27 simulator, launches it and fails if the process is gone, a crash report appears, or UIKit logs the UIScene error |

## Verification matrix

| Check | How | Result |
|---|---|---|
| JS behaviour unchanged | `bun run test` (376 suites / 4932 tests) | pass |
| Typecheck | `bunx tsc --noEmit` | only 2 pre-existing test-only errors |
| Pods resolve on 0.88 | CI `pod install` (xcode-27) | pending |
| Archive on current toolchain | `ios-release.yml` on `macos-26` | pending |
| **Launch under iOS 27 SDK** | `ios-sdk-verify.yml` runner `xcode-27` | pending |
| Archive under Xcode 27 | `ios-release.yml` after runner flip | pending |
| Android unaffected | `android-release.yml` on `main` (publish stays gated) | pending |
| Push / deep link / maps / splash on a real device | owner device pass after TestFlight build | pending |

## Order

1. `main`: RN 0.88 + UIScene + verify workflow (shipping runner still `macos-26`).
2. Green `ios-sdk-verify` on `xcode-27` **and** green archive on `macos-26`.
3. Flip both iOS jobs to `xcode-27`; re-run archive + launch verify.
4. Next version bump ships the Xcode 27 build to TestFlight for owner device testing.
5. Production build before **February 2027** (buffer ahead of the April cut-off).

## Remaining before the April 2027 submission

- iPhone Duo screenshots (1398×2034 outer, 2007×2853 inner) become required for
  apps built with the **iOS 27.1 SDK or later** — the `xcode-27` image defaults
  to 27.1, so this lands with the first Xcode 27 release.
- iOS 27 makes iPhone app windows resizable; orientation locks may not hold.
  Verify layouts on iPhone Duo (outer/inner) and rotation.
- Liquid Glass: native nav bars/alerts adopt the new look on the iOS 27 SDK; do a
  visual pass (no `UIDesignRequiresCompatibility` in this app).

## Rollback

Revert the runner to `macos-26` (already the case until step 3). Nothing ships
through TestFlight without the owner-approved environment gate.

## Findings during verification (2026-12-02)

- **Podfile.lock** crossed the 0.87 → 0.88 pod graph and blocked `pod install`;
  dropped and regenerated from a green install on the `xcode-27` image
  (CocoaPods 1.17.0), committed as `e0fe126`.
- **Pods are arm64-only** (Podfile post_install pins `ARCHS = arm64`), so the
  launch verify builds `ARCHS=arm64`; a generic two-slice simulator build
  fails with `no such module 'FirebaseCore'`.
- **reanimated 4.7.0** read `UIApplication.delegate.window` in its keyboard
  observer — a scene-lifecycle crash; bumped to 4.8.0 + worklets 0.14.1
  (`0689f0a`).
- **Kotlin** aligned to 2.2.0, the version RN 0.88.1 builds its AAR with.
- **Archive signing is blocked by an Apple account certificate limit**, not by
  this migration: see `deferred-work.md`. Device compile is proven unsigned in
  `ios-sdk-verify.yml` instead.
