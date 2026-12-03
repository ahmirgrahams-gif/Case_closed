# Case Closed AI — Update Log

## v0.5.0 — December 3, 2026

- Replaced customer API-key intake with a no-key, offline, **symptom-first** troubleshooting flow.
- Added starter prompts, relevant conditional follow-up questions, evidence-backed but tentative hypotheses, safe steps, and tests for the original symptom.
- Preserved the original startup animation, Windows tray monitor, and real Defender integrations.
- Added a first **Case Closed Shield** Chrome/Edge extension prototype with five published third-party tracker rules, configurable tracker toggle, personal domain blacklist, blocked-site warning and file-character branding.
- Added creative product website under `docs/index.html` with animated investigation board, release descriptions and GitHub installer links.
- Added initial unit/UI test coverage for typed investigations and browser domain rules.
- Updated Windows installer packaging to include the offline rules engine.
- **Limitations:** the offline investigator is a bounded rules system, not a generative language model; the browser shield does not yet perform malware URL reputation analysis, download scanning, or full tracking protection; this product does not replace Windows Defender.

## v0.5.0 — December 3, 2026 (development release)
- Replaced the consumer-facing API-key form with a freeform symptom description, optional suggested starting points, and conditional offline follow-up questions.
- Added basic evidence-aware troubleshooting explanations, safe action suggestions, and a verification checklist, with unknown root causes explicitly labeled as unconfirmed.
- Connected a device-scan finding to the symptom-based investigation and continued saving user-confirmed outcomes to the local casebook.
- Added the **Case Closed Shield** Chromium browser extension prototype with five disclosed third-party tracker rules and an editable personal domain blacklist. Matching blacklisted top-level navigations redirect to an explanatory local warning page.
- Added the animated file mascot to the extension popup and blocked-site experience. Tab closing is only a user-invoked action.
- Added a responsive Case Closed AI product website in `site/` with feature explanations, Windows installer links, version history and an animated mascot.
- Added GitHub workflows for Pages hosting, extension ZIP packaging, and regression tests. Windows and browser integration testing remains necessary before a production release.
- No automatic malicious-site classification, file-system minifilter driver, malware signature engine, antivirus replacement, hosted AI, or automated repairs are included. Do not disable Windows Defender.

## v0.4.0 — November 19, 2026
- Added an in-app Update Log view with prior version summaries.
- Added background device-health monitoring on a 15-minute schedule while the application stays active in the Windows system tray.
- Closing the main window hides it to the system tray; **Quit** from the tray stops the app and monitoring.
- Added optional Run at Windows sign-in and user controls to pause recurring monitoring or disable notifications.
- Added native Windows notifications and animated walking case-file mascot near the lower-right corner for newly observed review findings.
- Added an Alerts & files screen with actual monitored findings and Microsoft Defender detection **history**; history is not automatically classified as an active infection.
- Added user-selected file inspection: size, path, modification date, SHA-256 for files up to 256 MiB, type and Defender history reference.
- Added individually confirmed **Move to Recycle Bin** for an inspected ordinary file outside protected Windows/application locations; no automatic deletion or permanent erasure.
- Added unit tests for how the monitor distinguishes health findings from transient CPU activity and remediated Defender history.

## v0.3.0 — November 19, 2026
- Branded Windows NSIS installer, desktop and Start menu shortcuts.
- Cinematic logo startup with folder, magnifying glass, light sweep and animated evidence thread.
- Optional OpenAI API-powered case-specific investigation using user supplied API key, symptoms, previous answers and explicitly attached OS observations.
- User-selectable save of AI case summaries in the local casebook.

## v0.2.0 — November 19, 2026
- Native on-demand CPU, memory, storage, firewall and Microsoft Defender protection status checks.
- Optional DNS and HTTPS connectivity tests.
- User-approved Microsoft Defender Quick Scan request.
- Evidence board visualizations from measured device observations.

## v0.1.0 — November 19, 2026
- First desktop and browser review app: case files, animated investigation board, guided questions and casebook.

## Security and current limitations
Case Closed AI is **not a replacement for Microsoft Defender** and does not detect malware independently. A filename or extension alone is never sufficient to identify a file as malicious. Background monitoring does not operate after choosing Quit, when the computer is shut down, or when the application is not running. AI investigation requires an optional, separately billed API key and may produce incorrect advice. File removal requires explicit confirmation and uses the Recycle Bin, not permanent deletion. Not all Windows Security history records indicate an active threat.
