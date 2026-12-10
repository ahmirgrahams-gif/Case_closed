# Case Closed AI — Update Log

## v0.13.0 — December 10, 2026 (recover and continue real case work)

- Recover one unfinished local investigation after a quit, restart or reload, preserving the actual answers, observations and verification work.
- Continue a saved open case and explicitly update the same case record. Resolved records remain read-only, and the verification requirements still apply.
- Report failed local storage writes instead of claiming the case or draft was saved.
- Normalize Windows Firewall's enum/string settings before displaying them, and keep unavailable policy values unknown instead of calling them disabled.
- Give explicit Mac storage problems Mac-specific questions and checks while preserving the existing PC/Windows guides and data-protection precautions.
- Exercise the actual installed Windows app in CI, in addition to packaged Mac launch/persistence checks and the existing browser and rule suites.
- Retain the focused five-minute presentation, installer artwork and exact original startup animation.

## v0.12.0 — December 10, 2026 (focused presentation workflow)

- Added a five-minute presentation path around the real monitor investigation, with simpler core navigation and optional advanced tools.
- Kept actual diagnostic answers, action observations, verification and full Casebook records; presentation mode does not fabricate a repair or bypass resolution requirements.
- Added concise presentation/rehearsal guidance covering the audience, three IT facts, team contributions and judge questions.
- Preserved the original startup animation, artwork and timing. Only the prelaunch installation graphics use the refined artwork.


## v0.11.1 — December 10, 2026 (installer-only graphics correction)

- Restored the original startup screen, animation, app mark and 3.6-second minimum timing exactly as requested. The appearance changes belong to the Install/Next/Finish setup experience before the app opens.
- Retained the refined Windows installer header/sidebar and installer-only icon, plus the Mac drag-to-Applications disk-image background. The in-app mark and startup artwork remain the original design.
- Kept sidebar buttons stable during asynchronous native capability loading, fixing an intermittent lost Casebook click after reload. A regression forces the refresh between pointer-down and pointer-up.
- Rebuilt the Windows installer and universal Mac app with the same Mac compatibility, troubleshooting records and verification behavior from v0.11.0.


## v0.11.0 — December 10, 2026 (Mac review build and installer polish)

- Added a universal macOS app for Apple Silicon and Intel, a drag-to-Applications DMG, macOS 11 minimum metadata, and an explicit ad-hoc review-signing hook. This is not Developer ID signed or Apple notarized.
- Added a macOS workflow that verifies both executable architectures and bundle integrity, then launches the same packaged app on Apple Silicon and Intel and saves/reloads a verified monitor case.
- Made native controls and setup links platform-aware. Windows Defender/history/Authenticode features remain available on Windows and are not offered as Mac functions. Mac login launch is unavailable in this review build.
- Added native macOS menu/menu-bar behavior, Mac-safe file review boundaries, user-level browser discovery, and honest memory/diagnostic reporting.
- Refined the folder/lens app icon, branded Windows installer header/sidebar, Mac installation background, and startup screen. Replaced the long decorative startup progress animation with a short workspace-opening state.
- Preserved answer-driven hardware checks, the six troubleshooting stages, user-observed action results, verification gates, and complete saved cases from v0.10.0.
- Hardware guides may investigate a different computer from the host Mac. Follow the affected device's service instructions; integrated Mac memory/storage is not treated as a user-reseatable PC part.


## v0.10.0 — December 10, 2026 (recorded troubleshooting)

- Recognize additional everyday power, RAM and storage descriptions with a shared browser/CommonJS/ESM scope policy.
- Make hardware diagnoses and leading checks depend on display substitutions, power state/source comparisons, drive interface/detection level, data-protection needs and RAM observations.
- Separate the six standard troubleshooting stages from six suggested checks. Collect theory-test results, plan/fix notes and the observed result of each action marked attempted.
- Enforce outcome validation before saving: a complete user-reported retest for resolution, or an explicit reason/next action for an open case. Retain readable answers and full stage records in Casebook and exports, including after reload.
- Include the original three diagnostic answers in local and hosted AI requests. Preserve recorded action identities and ignore stale AI/scan responses from a previous case.
- Add six distinct typed/shortcut scenario paths, outcome and export persistence coverage, and separate automated checks from physical demo-laptop acceptance.
- Keep desktop build version 0.10.0 distinct from the unchanged Shield extension version 0.9.0. This remains an unsigned review build.

## v0.9.0 — December 8, 2026 (Shield setup assistant)
- Added a **three-step Browser Shield installation assistant** inside the Windows desktop app: detect installed Chrome/Edge, open the correct browser extensions manager, and verify pairing.
- Chrome/Edge store installation buttons appear **only after a real, validated listing URL is configured** in `desktop/shield-stores.json`. No invented store ID or false published status.
- Kept **Load unpacked** as a clear developer-preview fallback; users still approve installation in Chrome/Edge.
- Added a short-lived **six-digit pairing code** generated on the desktop and entered once in the Shield popup. The desktop listens only on `127.0.0.1` and verifies a random per-extension token with periodic heartbeats.
- Added real **Connected / Not connected** status. Detecting a browser is not treated as proof Shield is installed.
- Expanded the first-install tutorial with **Set up Shield now**, opening the assistant directly. Existing installations receive the updated tutorial version.
- The pairing channel exchanges only the pairing token and heartbeat. Browsing history, downloaded files and page contents are **not synchronized**.
- Added unit tests for browser detection, store URL validation, code expiry and pairing, and UI tests for the setup wizard and connection states.
- The bridge is a convenience status link—not a privileged security boundary against malware already running locally. The product remains a developer preview, not a Windows Defender replacement.


## v0.8.0 — December 3, 2026 (Windows review build)
- Fixed a renderer-script syntax failure that could stop the whole UI from loading and make buttons appear nonfunctional.
- Added a built-in **Shield & website** hub in the sidebar and dashboard. It opens the unpacked extension folder and locally bundled website preview from the installed Windows application, with clear instructions for Chrome/Edge developer-mode installation.
- Bundles `browser-extension/` and `site/` as real Windows installer resources instead of assuming that the user knows how to find them on GitHub.
- Added a **Scan and attach findings** action inside typed investigations. Actual read-only OS measurements can be gathered, labeled with their source, and attached before Qwen3.5 or offline troubleshooting.
- Kept **offline symptom-specific troubleshooting** as an independent path when Ollama is missing, the model is slow, or hosted AI is unconfigured. No cloud request is required for this path.
- Loaded the support-scope validator as a compatible local script so it works with Electron's restrictive Content Security Policy and file-based renderer.
- Expanded the first-run tutorial to show the companion extension, website and evidence-first workflow; added interaction tests for typed cases, evidence, companion actions and off-topic refusal.
- This release remains an unsigned Windows review build, **not** a Windows Defender replacement or an independently validated antivirus.


## v0.7.0 — December 3, 2026 (desktop preview; hosted AI requires publisher setup)
- Added a six-step, first-launch interactive tutorial: describe a problem, choose online/offline, scan, review alerts, verify the fix; users can skip and reopen it from **How it works** in the sidebar.
- Added the desktop client for a **publisher-hosted online AI investigator**, with explicit per-case consent and no customer API keys. If unavailable, offline troubleshooting continues.
- Added cloud AI case summaries, likely explanations, step-by-step guidance, verification and follow-up questions to the existing investigation screen.
- Added a Cloudflare Worker gateway using OpenAI structured Responses, server-held API credentials, bounded requests, abuse-rate controls and `store:false`.
- Added operator-only configuration for the hosted AI endpoint via the GitHub Actions repository variable `CASE_CLOSED_AI_URL`; no model provider secret enters the desktop bundle.
- Added new integration regression tests for the first-run tutorial, user consent, online results and safe fallback, plus narrower typed-problem test coverage.
- **Deployment status:** the hosted Worker is only source code until the operator provisions Cloudflare, a provider API secret, quotas and a reachable HTTPS endpoint. A Windows installer with no configured endpoint remains offline-only. Do not advertise this preview as live until the service is deployed and end-to-end verified.

## v0.6.0 — December 3, 2026 (beta review)
- Case Closed Shield now consumes Chrome/Edge download safety signals, warns about executable downloads, and tracks the specific file name, website hostname, origin of the warning, and why it requires review.
- Added an opt-in toggle to attempt to cancel browser-classified dangerous downloads and downloads from a user-blacklisted domain. No automatic deletion of previously downloaded files.
- Added a bottom-right animated mascot in browser pages for download warnings, a local findings history, and a clear-all action.
- Added a Windows file review vault for explicitly chosen ordinary files in Downloads, Desktop or Documents (128 MiB maximum per file), including SHA-256 verification and user-confirmed restoration without overwriting an existing file. This is not hardened antivirus quarantine.
- Added Windows Authenticode signature information and exact Defender file path matching to improve explanation accuracy.
- Added original-symptom verification checklists and follow-up OS-health checks for cases with measured findings; a health snapshot is not proof of a repair.
- Added tests for download warnings, quarantine policy, file evidence interpretation and verification UI behavior.
- Still missing: independent malware signatures/heuristic engine; hardened real-time file scanner, signed kernel integration, autonomous classification; production quarantine testing; security/privacy audits; vetted extension store listing; trusted publisher signing; a published live website until GitHub Pages is enabled.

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
