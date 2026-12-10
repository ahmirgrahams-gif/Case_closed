# Case Closed AI 0.13.0 — case reliability acceptance

## Why this update exists

The 0.12.0 presentation build passed 144 unit/state tests and 47 browser tests on Windows and Linux. A deeper review found two gaps outside those tests: unfinished investigations existed only in renderer memory, and saving an open case made it impossible to continue that same case. Restarting for a verification step therefore interrupted real work. An explicit Mac SSD description also reached Windows-only observation choices.

Version 0.13.0 addresses these workflows. The changes must pass the acceptance checks below before a current-build result is recorded. A synthetic saved case tests software behavior; it does not establish that the app repaired physical hardware.

## Acceptance record

| Behavior | Current-build result |
| --- | --- |
| Recover entered answers, checks and notes after reload | Pending final build |
| Preserve an unfinished draft while viewing Casebook | Pending final build |
| Continue a saved open case and update the same ID | Pending final build |
| Keep the prior saved outcome until an explicit successful update | Pending final build |
| Enforce actual-action results and verification before resolution | Pending final build |
| Report storage failures without a false saved status | Pending final build |
| Explicit Mac drive questions and checks remain Mac-appropriate | Pending final build |
| Existing six power/RAM/HDD/SSD/display scenarios still pass | Pending final build |
| Windows Firewall states match an independent read-only OS observation | Pending final build |
| Install and launch the real Windows EXE; quit/reopen and retain cases | Pending final build |
| Launch the packaged universal Mac app on Intel and Apple Silicon | Pending final build |
| Original startup source, logo and 3,600 ms minimum retained | Pending final build |

## Product limits

The app helps a person investigate and document a problem. Offline guides use curated rules; OS measurements use the installed app's native bridge; optional AI needs a separately available model or hosted service. Suggested causes remain theories, and user-entered verification is not independent proof of a repair.

One unfinished investigation and saved cases are held in the local app profile without encryption or cloud synchronization. Exported tickets provide a separate copy of the case record. Older records that cannot be restored faithfully must remain available for viewing/export, with an explanation instead of fabricated answers.

The review installers are not production publisher-signed/notarized releases. CI does not establish Gatekeeper/SmartScreen behavior on the demo laptop, every supported OS version, actual hardware repair, or willingness to pay. A real-device rehearsal and independent users completing representative cases are still required before offering this as a paid product.

## Native status reference

Microsoft defines the firewall Enabled setting as [GpoBoolean: True, False or NotConfigured](https://learn.microsoft.com/en-us/powershell/module/netsecurity/set-netfirewallprofile). Its [JSON documentation](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/convertto-json) distinguishes enum serialization from Boolean values. The collector now emits the enum's text explicitly, normalizes known values and retains unknown states. The Windows installed-app test compares the displayed result with a separate read-only PowerShell observation when available; it does not change firewall settings.
