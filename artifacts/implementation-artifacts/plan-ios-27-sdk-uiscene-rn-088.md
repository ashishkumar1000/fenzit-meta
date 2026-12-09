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
| Pods resolve on 0.88 | CI `pod install` (xcode-27) | pass (runs 46881395508, 46910158133) |
| Archive on current toolchain | `ios-release.yml` on `macos-26` | superseded by the `xcode-27` archive below |
| **Launch under iOS 27 SDK** | `ios-sdk-verify.yml` runner `xcode-27` | pass (runs 46881395508, 46881377285) |
| Archive + sign + export under Xcode 27 | `ios-release.yml` from `release` | pass (runs 46891725701 unsigned, 46910158133 signed IPA) |
| Android unaffected | `android-release.yml` on `main` (publish stays gated) | pass (run 46870621088, APKs + AAB) |
| Ship 1.4.12 to TestFlight | `ios-release.yml` from `release` | pass — build 10412 processed, Ready to Submit (run 46910158133) |
| Push / deep link / maps / splash on a real device | owner device pass on TestFlight build 10412 | pending |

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

- **RNFB messaging crashes a scene-based app at launch.** 26.4.1 sends
  `-window` to the app delegate unguarded on
  `UIApplicationDidFinishLaunchingNotification`; the template's `AppDelegate`
  has no window, so launch dies with `unrecognized selector`. Fixed by keeping
  a mirrored `window` on `AppDelegate` (documented compatibility bridge); see
  `deferred-work.md` for removal. reanimated 4.8.0 guards the same pattern.
- **Launch failures are diagnosed by evidence, not guesses:** the verify step
  now records the built Info.plist manifest, the bundle contents, the
  unfiltered app/system log, simulator crash reports, and a
  `--console-pty` relaunch when liveness fails.

### Upstream check on the RNFB crash (2026-12-02)

- `RNFBMessaging+NSNotificationCenter.m` sends `-window` to the app delegate
  without `respondsToSelector`; upstream issue **#8796** describes exactly this
  and the RN 0.88 template's window-less `AppDelegate`.
- The guard shipped in **27.1.1** ("messaging, ios: guard AppDelegate window
  access for UIScene apps"), *not* in 26.4.2 — checked the v26.4.2 tag source.
- 27.x is not a drop-in: SPM-only Firebase, dynamic frameworks, Kotlin 2.4 on
  Android (`migrating-to-v27.mdx`), so the documented interim bridge
  (`AppDelegate.window` mirrored from the scene) is used instead.
- Independently reproduced pattern in other libraries (background-geolocation
  #2675); reanimated 4.8.0 already guards it.

## Result (2026-12-02)

Green on both runners at `3a11bbc`, without Firebase changes:

| run | runner | outcome |
|---|---|---|
| [46881395508](https://github.com/ashishkumar1000/fenzit-app/actions/runs/46881395508) | `xcode-27` | all steps success |
| [46881377285](https://github.com/ashishkumar1000/fenzit-app/actions/runs/46881377285) | `macos-26` | all steps success |

Evidence: unsigned `iphoneos` Release build compiles; arm64 simulator Release
build installs; the launched process has a numeric PID 30 s later; the
screenshot shows the real onboarding screen (JS booted, splash hidden, React
rendering); no `UIScene life cycle is required` line; zero crash reports.

`ios-release.yml` moved both jobs to `xcode-27` at `b9850df`. The signed
archive still cannot be proven here: Apple's account is at its distribution
certificate cap (`Choose a certificate to revoke`), which is independent of
this migration — see `deferred-work.md`. Owner device pass (ios27-4) remains.

### Release archive on xcode-27 (2026-12-02)

Dispatched `ios-release.yml` at `b9850df` (run
[46891725701](https://github.com/ashishkumar1000/fenzit-app/actions/runs/46891725701)).
Pods, tests and version gates pass on the new runner; `Archive` fails only with
`Choose a certificate to revoke. Your account has reached the maximum number of
certificates.` and the resulting missing `com.fenzit` profile. No other error on
the iOS 27 toolchain, so the remaining blocker is the Apple account certificate
cap, not the migration.

## 1.4.12 on TestFlight (2026-12-02)

Dispatched `ios-release.yml` on `release` at `e1c64ff` (run
[46910158133](https://github.com/ashishkumar1000/fenzit-app/actions/runs/46910158133)):
`Archive App Store IPA` green through Import distribution certificate → Archive
→ Export, then `Publish to TestFlight (beta)` green — uploaded, waited for
processing, set the changelog from `release-notes/1.4.12.txt`, and fastlane
reported success. The TestFlight job sat queued for a macOS runner for ~36 min
(15:45 → 16:21 UTC); nothing failed.

App Store Connect, TestFlight → iOS, checked directly:

| Field | Value |
|---|---|
| Build upload | Version 1.4.12, Build 10412 — **Complete**, created 2 Dec 2026 9:54 PM |
| Build status | **Ready to Submit**, expires in 90 days (no installs/crashes yet) |
| What to Test | set, 465 chars (same release notes text) |
| Groups / individual testers | **0 / 0 — none added** |

**Caveat: the build is not installable yet.** `pilot upload` has no `--groups`
argument here, so its "Successfully distributed build to Internal testers" line
is cosmetic; ASC shows no group attached. TestFlight also has no groups on this
app, and the page still invites "create a group and invite testers". For the
owner device pass (ios27-4), create an internal group (or add an individual
tester) on build 10412 first, otherwise the TestFlight app will not offer it.
