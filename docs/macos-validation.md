# macOS review-build validation

Version: **0.12.0**. The original startup screen, app mark and animation timing are preserved. Presentation mode uses the same real case records and verification requirements. Current build results will be recorded after the new workflows finish.

## Platform contract

- Universal executable: Apple Silicon `arm64` and Intel `x86_64` in one app.
- Minimum OS metadata: macOS 11.0, matching [Electron 33's minimum macOS requirement](https://www.electronjs.org/blog/electron-33-0).
- Ad-hoc bundle-integrity signature, with Electron JIT and library-loading entitlements. No Developer ID certificate or Apple notarization is represented.
- App-level approval follows [Apple's Gatekeeper guidance](https://support.apple.com/en-us/102445). Managed devices may have stricter policies.
- Windows Defender, Defender history and Authenticode are Windows-only. No XProtect scan/infection claim is made on Mac. Mac login launch is unavailable in this review build.

## Automated acceptance

The `macos-review.yml` workflow builds on an Intel macOS 15 runner, checks both architecture slices and the ad-hoc signature, and runs `scripts/mac-smoke.cjs` against the **packaged app**. A second Apple Silicon macOS runner downloads that same app ZIP, verifies its signature and runs the same smoke test. The source-tree Electron executable and browser mocks are not substituted for this check.

The smoke run checks the native platform/capability bridge, local CPU/memory/storage observations, the absence of Windows Defender controls on Mac, and a complete monitor case through answer selection, actual-action notes, verification, save and reload. Test case observations are scripted inputs, not a claim that physical hardware was repaired. Each run uses a temporary profile and leaves login/background monitoring disabled.

| Check | Status |
| --- | --- |
| Unit/state regression suite | Pending current build |
| Chromium UI suite, including Windows/Mac/browser presentation | Pending current build |
| Universal binary slices and signature | Pending current build |
| Packaged launch/case persistence — Apple Silicon | Pending current build |
| Same packaged app launch/case persistence — Intel | Pending current build |
| Windows installer rebuild and included resources | Pending current build |

## Limits and real-device rehearsal

The CI tests do not verify first-run Gatekeeper approval after an internet download, every macOS version since 11, a managed school Mac's policies, real browser-extension installation/pairing, live Ollama/model output, notification delivery, or physical hardware repair. The Mac mini/demo laptop still needs a manual install, the monitor demonstration and quit/reopen rehearsal before Demo Day.

The installation graphics have been refined. The original startup screen, app mark and animation timing are preserved. Artwork is not a security endorsement. Review-build signing limitations remain visible in the download instructions.
