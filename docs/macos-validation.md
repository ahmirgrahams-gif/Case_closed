# macOS review-build validation

Version: **0.13.0**, source commit [`666f5fd2d8817810419252aa6ce6c1596b335eaf`](https://github.com/ahmirgrahams-gif/Case_closed/commit/666f5fd2d8817810419252aa6ce6c1596b335eaf). Results recorded December 10, 2026. The original startup screen, app mark and animation timing are preserved. Presentation mode uses the same real case records and verification requirements.

## Platform contract

- Universal executable: Apple Silicon `arm64` and Intel `x86_64` in one app.
- Minimum OS metadata: macOS 11.0, matching [Electron 33's minimum macOS requirement](https://www.electronjs.org/blog/electron-33-0).
- Ad-hoc bundle-integrity signature, with Electron JIT and library-loading entitlements. No Developer ID certificate or Apple notarization is represented.
- App-level approval follows [Apple's Gatekeeper guidance](https://support.apple.com/en-us/102445). Managed devices may have stricter policies.
- Windows Defender, Defender history and Authenticode are Windows-only. No XProtect scan/infection claim is made on Mac. Mac login launch is unavailable in this review build.

## Automated acceptance

The `macos-review.yml` workflow builds on an Intel macOS 15 runner, checks both architecture slices and the ad-hoc signature, and runs `scripts/mac-smoke.cjs` against the **packaged app**. A second Apple Silicon macOS runner downloads that same app ZIP, verifies its signature and runs the same smoke test. The source-tree Electron executable and browser mocks are not substituted for this check.

The smoke run checks the native platform/capability bridge, local CPU/memory/storage observations, the absence of Windows Defender controls on Mac, and a complete monitor case through answer selection, actual-action notes, verification, save and reload. It quits with an unfinished presentation case, relaunches and resumes the exact notes/stage, completes the case, then quits/relaunches again and compares the saved record and exported ticket. Test case observations are scripted inputs, not a claim that physical hardware was repaired. Each run uses a temporary profile and leaves login/background monitoring disabled.

| Check | Status |
| --- | --- |
| Unit/state regression suite | **165/165 passed** on Mac, Windows and Linux |
| Chromium UI suite, including Windows/Mac/browser presentation | **54/54 passed** on Windows and Linux; platform bridges in browser tests are simulated |
| Universal binary slices and signature | **Passed** for the main executable and Electron framework: `x86_64` and `arm64`; deep/strict ad-hoc signature verification passed |
| Packaged launch/case persistence — Apple Silicon | **Pending**: job `149510167308` is queued; no native ARM runtime pass is claimed |
| Same packaged app launch/case persistence — Intel | **Passed**: packaged 0.13.0 on macOS 15.8.3, `darwin/x64`, Electron 33.4.11; unfinished draft recovered, six stages saved, exact case/export retained after restart; no renderer errors |
| Windows installer rebuild and included resources | **Passed**, including actual NSIS installation and native EXE launch, draft recovery, continuing an open case, and exact case/export persistence |

## Build and download evidence

- [Mac workflow run 48645279352](https://github.com/ahmirgrahams-gif/Case_closed/actions/runs/48645279352), Intel job `149505571309`: **success**. The separate Apple Silicon job has not run yet, so the overall workflow is not represented as fully complete.
- Intel native evidence artifact `16455803766` contains `result.json`, runtime output, startup/home/presentation/saved-case screenshots and the synthetic ticket. `passed` and `draftRecoveredAfterQuit` are true; all six presentation stage IDs are recorded and `rendererErrors` is empty. Assertions for exact final case and ticket equality completed successfully.
- The actual native Mac scan returned OS CPU counters, a free-memory snapshot and home-volume storage. It correctly labeled macOS memory pressure and antivirus/firewall checks as unmeasured. This is not a hardware-component or malware test.
- Mac download artifact `16456373406`: **181,144,856 bytes**, SHA-256 `8a051d615c6ad99e8c01315ef47d53f2e6ed6dcf5c9f7247b70008b894680611`. The downloaded ZIP matches GitHub's artifact size/digest, and all ZIP CRC checks pass.
- Exact package contents: `CaseClosedAI-0.13.0-mac-universal.dmg`, `START-HERE.txt`, `DEMO-DAY-GUIDE.md`, and `SHA256SUMS.txt`.
- Bundled DMG: **181,381,609 bytes**, SHA-256 `5fc0a98f4da9579d6bdb1ea518368a435119ada6002c14352829923747b49889`, matching the bundled checksum. The UDIF footer is present. This verifies download integrity; it does not establish notarization or first-run Gatekeeper behavior.
- [Windows run 48645279263](https://github.com/ahmirgrahams-gif/Case_closed/actions/runs/48645279263) and [Linux run 48645279151](https://github.com/ahmirgrahams-gif/Case_closed/actions/runs/48645279151) provide the current browser regressions. See [reliability-validation.md](reliability-validation.md) for the actual Windows installer and persistence evidence.

## Limits and real-device rehearsal

The Intel smoke test launches the packaged app from the build output. It does not exercise Finder drag-to-Applications installation or first-run Gatekeeper approval after an internet download. The CI tests also do not verify every macOS version since 11, a managed school Mac's policies, real browser-extension installation/pairing, live Ollama/model output, notification delivery, or physical hardware repair. The Mac mini/demo laptop still needs a manual install, the monitor demonstration and quit/reopen rehearsal before Demo Day. Native Apple Silicon testing remains pending until its queued job actually completes successfully.

The installation graphics have been refined. The original startup screen, app mark and animation timing are preserved. Artwork is not a security endorsement. Review-build signing limitations remain visible in the download instructions.
