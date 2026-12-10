# Case Closed AI 0.13.0 — case reliability acceptance

## Why this update exists

The 0.12.0 presentation build passed 144 unit/state tests and 47 browser tests on Windows and Linux. A deeper review found two gaps outside those tests: unfinished investigations existed only in renderer memory, and saving an open case made it impossible to continue that same case. Restarting for a verification step therefore interrupted real work. An explicit Mac SSD description also reached Windows-only observation choices.

Version 0.13.0 addresses these workflows. The results below were recorded on December 10, 2026, against source commit [`666f5fd2d8817810419252aa6ce6c1596b335eaf`](https://github.com/ahmirgrahams-gif/Case_closed/commit/666f5fd2d8817810419252aa6ce6c1596b335eaf). A synthetic saved case tests software behavior; it does not establish that the app repaired physical hardware.

## Acceptance record

| Behavior | Current-build result |
| --- | --- |
| Recover entered answers, checks and notes after reload | Passed in Chromium UI tests, actual installed Windows quit/relaunch test, and packaged Intel Mac quit/relaunch test |
| Preserve an unfinished draft while viewing Casebook | Passed in Chromium UI tests on Windows and Linux |
| Continue a saved open case and update the same ID | Passed in UI tests and actual installed Windows open/continue/resolve/relaunch test; no duplicate |
| Keep the prior saved outcome until an explicit successful update | Passed in UI tests; malformed/unsupported recovery data remains available instead of being silently overwritten |
| Enforce actual-action results and verification before resolution | Passed unit/state and UI regressions, including recovered drafts and continued cases |
| Report storage failures without a false saved status | Passed simulated storage-failure tests; current unsaved notes remain exportable |
| Explicit Mac drive questions and checks remain Mac-appropriate | Passed all 60 answer combinations in unit tests and the Mac-specific UI path |
| Existing six power/RAM/HDD/SSD/display scenarios still pass | Passed all six through typing and shortcuts on Windows and Linux |
| Windows Firewall states match an independent read-only OS observation | Passed actual Windows test; Domain, Private and Public profile values matched the separate PowerShell read |
| Install and launch the real Windows EXE; quit/reopen and retain cases | Passed against the app installed by the generated NSIS installer; final saved case and ticket matched exactly after restart |
| Launch the packaged universal Mac app on Intel | Passed native Intel CI job; detailed package evidence is recorded in [macos-validation.md](macos-validation.md) |
| Launch the same packaged app on Apple Silicon | Pending: Apple Silicon job is queued; no native ARM pass is claimed |
| Original startup source, logo and 3,600 ms minimum retained | Passed source comparison with original commit `75ba2ff84fbac1f52126b7808bd9f35f6729ec45` |

## Reproducible execution evidence

- [Windows build and installed-app test, run 48645279263](https://github.com/ahmirgrahams-gif/Case_closed/actions/runs/48645279263): **165/165 unit/state tests**, **54/54 Chromium UI tests**, successful NSIS build, actual silent installation, native app launch and restart checks. Runtime: app 0.13.0, Electron 33.4.11, Windows 10.0.26100, `win32/x64`. The scan measured two storage volumes; Defender reported attention and the firewall observation matched the independent reference. No renderer errors were recorded.
- [Linux validation, run 48645279151](https://github.com/ahmirgrahams-gif/Case_closed/actions/runs/48645279151): **165/165 unit/state tests** and **54/54 Chromium UI tests**. Browser tests use simulated platform bridges where a platform-specific UI is needed; they are distinct from native installed-app tests.
- [Mac build and native tests, run 48645279352](https://github.com/ahmirgrahams-gif/Case_closed/actions/runs/48645279352): Intel job `149505571309` passed; Apple Silicon job `149510167308` was queued when this record was written. See the Mac validation record for the architecture, signature and packaged runtime evidence.
- Windows installer artifact `16455866685`: **82,012,291 bytes**, SHA-256 `baa1f4255a2b0d00e837a565a71497c2d127f953a0e69f57c1f62ff046297d83`. The downloaded ZIP matches GitHub's artifact size/digest and passes all CRC checks. It contains `CaseClosedAI-0.13.0-Setup.exe`, `START-HERE.txt` and `DEMO-DAY-GUIDE.md`.
- Windows native evidence artifact `16455698119` contains the runtime report, native scan, recovered-draft and saved-case screenshots, ticket, and process log. Its assertions include `draftRecoveredAfterRestart`, `openCaseContinuedAndResolved`, and `restartedWithExactCaseAndExport`, all true.

The Windows test actually installs and runs the packaged EXE. The Mac native test actually launches the packaged app. Their case answers and repair observations are scripted acceptance data. Neither test performed a physical cable repair or the team's demo-laptop rehearsal.

## Product limits

The app helps a person investigate and document a problem. Offline guides use curated rules; OS measurements use the installed app's native bridge; optional AI needs a separately available model or hosted service. Suggested causes remain theories, and user-entered verification is not independent proof of a repair.

One unfinished investigation and saved cases are held in the local app profile without encryption or cloud synchronization. Exported tickets provide a separate copy of the case record. Older records that cannot be restored faithfully must remain available for viewing/export, with an explanation instead of fabricated answers.

The review installers are not production publisher-signed/notarized releases. CI does not establish Gatekeeper/SmartScreen behavior on the demo laptop, every supported OS version, actual hardware repair, or willingness to pay. A real-device rehearsal and independent users completing representative cases are still required before offering this as a paid product.

## Native status reference

Microsoft defines the firewall Enabled setting as [GpoBoolean: True, False or NotConfigured](https://learn.microsoft.com/en-us/powershell/module/netsecurity/set-netfirewallprofile). Its [JSON documentation](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/convertto-json) distinguishes enum serialization from Boolean values. The collector now emits the enum's text explicitly, normalizes known values and retains unknown states. The Windows installed-app test compares the displayed result with a separate read-only PowerShell observation when available; it does not change firewall settings.
