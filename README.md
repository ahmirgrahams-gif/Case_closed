# Case Closed AI

**Don't guess. Investigate.** A Windows and macOS diagnostic and troubleshooting app with a detective-themed evidence board, background alerts, and a companion browser extension in development. The product is a prototype—not a replacement for Microsoft Defender or other dedicated anti-malware products.

## Download the app — latest available Windows build

**[Download Case Closed AI for Windows (latest build)](https://github.com/ahmirgrahams-gif/Case_closed/actions/workflows/windows-review.yml?query=branch%3Amain+is%3Asuccess)**

1. Open the link above and choose the newest **successful** run on the **main** branch.
2. Under **Artifacts**, select **CaseClosedAI-Windows-review-unsigned**. GitHub may ask you to sign in to download workflow artifacts.
3. Extract the downloaded ZIP, then run the `CaseClosedAI-0.13.0-Setup.exe` installer if that is the filename provided in the build. Read the actual filename when newer versions appear.
4. Keep Microsoft Defender enabled. The installer is **unsigned**, so Windows SmartScreen may flag its unverified publisher. Do not bypass security warnings unless you trust the source and understand the risk.

**Official releases:** [View published releases](https://github.com/ahmirgrahams-gif/Case_closed/releases/latest). No GitHub Release is published yet. An Actions artifact is a **review/test build**, not a signed or independently verified production release. Workflow artifacts expire, so the latest successful run must be checked.

## Download the app — macOS review build

**[Download Case Closed AI for Mac (latest successful build)](https://github.com/ahmirgrahams-gif/Case_closed/actions/workflows/macos-review.yml?query=branch%3Amain+is%3Asuccess)**

1. Select the newest successful run on `main`, then download **CaseClosedAI-Mac-universal-review** under Artifacts.
2. Extract the ZIP and open `CaseClosedAI-0.13.0-mac-universal.dmg` (or the version named in your download).
3. Drag **Case Closed AI** to **Applications**, wait for the copy to finish, then launch it from Applications.

The universal app includes **Apple Silicon and Intel** executables and requires **macOS 11 or later**. It has an **ad-hoc integrity signature**, not an Apple Developer ID signature or Apple notarization. macOS may warn about an unverified developer. Read [Apple's guidance](https://support.apple.com/en-us/102445) and the included `START-HERE.txt`; an app-specific exception should only be made for a download you trust. A managed Mac may require its administrator's approval. Do not disable system-wide protection.

The Mac version includes offline investigations, complete Casebook records/export, CPU/memory/disk observations, optional network checks, local Ollama integration, and Chrome/Edge Shield setup. **Defender scanning/history and Windows Authenticode inspection remain Windows-only.** Mac observations do not report XProtect scan results or certify a device malware-free. Login launch is unavailable in this Mac review build. File actions remain subject to macOS permissions. [Mac validation record](docs/macos-validation.md).

## Five-minute presentation

Choose **Start five-minute demo** for a focused monitor investigation using the real troubleshooting rules and local Casebook. The walkthrough keeps the problem, three diagnostic questions, likely cause, observed check, verification and saved case in one clear route. Answers and results are entered by the presenter; the app does not invent a successful repair. If verification is unavailable, save an open case with the reason and next step.

Core navigation emphasizes Home, Open a case and Casebook. Additional scanning, AI and security tools remain optional. The original smooth startup animation is preserved; installation artwork is updated separately.

The included [Demo Day guide](docs/demo-day-checklist.md) provides a five-minute outline, three IT facts, teammate/judge preparation and a real-laptop rehearsal checklist.

## Continue real troubleshooting across restarts

Version 0.13.0 adds local recovery for one unfinished investigation. After restarting the app, use **Resume draft** on Home to recover the recorded answers, attempted actions and observations. Saving a case remains an explicit action. If the local storage write fails, the app reports that the work has not been saved.

Saved open cases can be continued from Casebook. The next explicit save updates the same case instead of creating a duplicate, and resolving it still requires the full action and verification record. The previous saved outcome stays intact while you work on the continuation. Existing resolved records stay read-only.

Drafts and cases stay in the app's local profile; they are not cloud backups or encrypted records. Export a case ticket when you need a separate copy. The [reliability validation record](docs/reliability-validation.md) distinguishes automated acceptance from the team's real-device rehearsal.

## Mac compatibility and installation polish

- Universal macOS app with a drag-to-Applications disk image and a native menu-bar icon/application menu.
- Platform-aware scan, alerts, file-review, startup, and AI setup controls; Mac users receive the Mac Ollama download page.
- Native packaged-app tests on Apple Silicon and Intel, including read-only OS observations and a monitor case saved and reloaded from Casebook.
- Refined Windows installer artwork and a Mac drag-to-Applications window. The original app icon and smooth startup animation are preserved. Graphics do not change the review build's publisher-signing status.
- The same answer-driven hardware guides, verification gates and full case records from v0.10.0 remain available on both platforms.

## Hardware investigations (development version)

The investigation engine recognizes RAM installation/detection, monitor **no signal**, missing HDD/SSD drives, and computer power failure, including ordinary descriptions such as “My PC has no power.” It asks **three diagnostic questions before showing possible causes**, compares at least **two explanations**, and provides **six suggested checks** selected using the answers. Hardware actions include power isolation, manufacturer-specific service precautions, escalation, and safeguards against accidental drive formatting or data loss. A suggested cause is not a confirmed diagnosis.

## What's in v0.10.0 — recorded troubleshooting

- **Answers change the investigation.** Monitor cable, input and monitor substitutions are separate choices. Absent power takes priority over display parts. SATA, NVMe and USB drives receive relevant connection/controller checks, and desktop/laptop power checks account for the source tests already completed.
- **One input policy across desktop, browser and hosted service.** Everyday no-power, RAM and drive descriptions and typographic apostrophes are recognized without removing the restrictions on unrelated requests.
- **Six methodology stages, separate from suggested checks.** The case follows identification, probable-cause theory, theory test, plan/implementation, full-function verification/prevention, and documentation. The stage sequence uses the standard A+ methodology; see the source and classroom-alignment note in the validation log.
- **Record what happened.** Each marked action needs an observed result. Resolving a case also requires theory-test and plan/fix notes, every verification item, and a written retest result. An open case needs a reason and next action; a safe stop can be saved without attempting internal hardware work.
- **Complete local handoff.** Casebook and text exports retain readable questions/answers, the likely cause, action results, verification or open reason, notes and all six stage records. Saved cases remain unchanged by later AI requests; older cases still export with missing details labeled.
- **AI receives the diagnostic context.** Both optional AI paths receive the original three readable answers plus recent followups. Recorded checks stay stable, and an old asynchronous response cannot replace a new case's findings.

[Hardware validation log](docs/hardware-validation.md) records six distinct scenarios through typed and shortcut entry, branch comparisons, save/reload/export coverage, and the separate real-device acceptance checklist. Browser tests simulate native Windows/AI responses. They do not establish actual hardware repair, native integration on the demo laptop, or AI answer quality. [Demo rehearsal guide](docs/demo-day-checklist.md).

## What's in v0.9.0

### Browser Shield setup assistant (new in v0.9.0)

In the installed Windows desktop application, open **Shield & website**. The new three-step assistant:

1. Detects Google Chrome and Microsoft Edge in their usual Windows installation folders. Detection alone does **not** mean the extension is installed.
2. Offers the appropriate official store installation page **only when a real listing URL is configured** in `desktop/shield-stores.json`. Until then, click **Open Shield folder**, open the detected browser's extension manager, enable Developer mode and choose **Load unpacked**. Select the folder containing `manifest.json`.
3. Click **Generate pairing code**, open Shield from the browser toolbar, type the six-digit code under **Connect to Case Closed AI**, then click **Check connection** in the desktop app. The code expires after 5 minutes; the extension sends a periodic authenticated heartbeat on `127.0.0.1:47863`.

The desktop marks Shield **Connected** only after a real authenticated heartbeat. If the browser is closed, extension service worker is suspended, or desktop is not running, the status can show **Not connected** until they communicate again. A status link is not evidence of antivirus efficacy.

The pairing exchanges only a temporary code, a random token and connection status, **not** page content, downloads, or browsing history. The local endpoint is not protection against malicious software already running on the computer.

To publish the extension: complete review with the official Chrome Web Store and Microsoft Edge Add-ons; then set the **verified live listing URLs** in `desktop/shield-stores.json`, rebuild and sign the Windows installer. Do not fill these with fabricated links. Installation always requires the browser's confirmation.

The first-run tutorial now includes **Set up Shield now**. Users upgrading from prior builds see the revised tutorial once, and can reopen it using **How it works**.

### Evidence-first investigations and built-in companion hub

- From **Open a case**, type an ordinary computer problem in your own words. Click **Scan and attach findings** if you want read-only Windows CPU/memory/storage/security observations linked to the case. This is optional and not a malware-clean bill of health.
- **Offline troubleshooting remains available without a model**. It uses symptom-focused guides and labeled OS observations, not generic conversational AI. If Ollama fails, its error does not prevent using the offline path.
- **Local Qwen3.5 via Ollama** can provide additional written explanations when the user installs and starts Ollama and downloads the selected Qwen3.5 model. No customer API key is required.
- The sidebar and home dashboard now include **Shield & website**. In the installed Windows app, click **Open Shield installation folder** to view the bundled unpacked extension, then load it using Chrome/Edge Developer mode → Load unpacked. **Open bundled website preview** works locally; the separate public GitHub Pages site requires deployment.
- The Windows installer includes the add-on folder and website preview as real extra resources. It does **not** bypass browser extension installation consent.
- The installer startup animation remains unchanged. A regression test now syntax-checks the actual renderer script so broken buttons are caught before packaging.

### Live AI and first-install experience

- The first time you open Case Closed AI, a **seven-step interactive walkthrough** explains writing a problem, online versus offline help, scanning, background alerts, and verifying a solution. Skip it or reopen it any time using **How it works**.
- The desktop application now has an opt-in **publisher-hosted AI investigator**: type any problem, approve sending the description and selected evidence, and receive a tailored explanation, safe steps, verification checks, and optional follow-up questions. Customers never supply an API key.
- **The service is not automatically live when you build the desktop app.** The project owner must deploy and fund the backend, provide a secure server-side provider key, and set the nonsecret `CASE_CLOSED_AI_URL` GitHub Actions variable. If unavailable, the UI clearly offers offline troubleshooting. See [hosting guide](ai-service/README.md).
- No AI-generated answer can execute commands, remove files, or disable protection; the user makes and verifies any safe changes.

### Windows desktop app
- **Describe your problem freely**. No category selection, developer account, customer API key, or remote AI service is required for the basic guided investigation.
- **Suggested starters**: Wi-Fi disconnecting, slow computer, suspicious file, crashing application, printer, no internet, and startup/power problems.
- **Adaptive offline follow-up questions**. The questions change in response to the symptom and answers, then show a likely direction, the reasons, safe checks, and ways to retest the original symptom. This is **curated rule-based troubleshooting**, not generative AI, and not an independently verified diagnosis.
- **Native OS health checks**: CPU activity, memory, disk, firewall, Microsoft Defender status, and optional network checks. The case UI keeps real OS findings distinct from user-reported symptoms and guesses.
- **Security review**: read Windows Security/Defender detection history when accessible, request a built-in Defender Quick Scan with user approval, inspect a user-selected file, and optionally move an ordinary non-protected file to the Recycle Bin after explicit approval. v0.6 adds Windows Authenticode publisher-signature status and exact Defender file-reference matching.
- **Background monitoring**: approximate 15-minute local checks while Case Closed AI is running in the system tray; new review findings can trigger an animated walking file-detective popup and Windows notification.
- **Limited review vault**: user-selected ordinary files from Downloads, Desktop or Documents, up to 128 MiB, can be moved into an app-local holding folder after confirmation and restored with explicit confirmation. The stored hash is verified before restoration and existing destination files cannot be overwritten. This is **not hardened antivirus quarantine**.
- **Original-symptom verification**: users must check the relevant verification tasks before recording a resolved case. Cases with attached OS findings can run an additional health scan and compare observed statuses. This comparison alone does not prove the reported symptom was fixed.
- **Brand**: branded Windows setup app, desktop/Start menu shortcuts, dark title bar, cinematic startup animation, evidence board, local casebook, and release notes.

The desktop app does not independently scan files for malware signatures, intercept every Windows download, offer kernel-level protection, perform automatic virus removal, or replace Windows Defender. **Keep Windows Defender enabled.**

### Case Closed Shield — browser add-on (unpacked developer preview)

Source: [browser-extension/](browser-extension/)

Features:
- A small **published set of five third-party tracking endpoints** blocked using Chrome/Edge declarative request rules, with on/off control.
- A **personal blacklist**: you can add a domain or block the current site. Matching top-level browser navigation redirects to the local Case Closed Shield warning page.
- The **walking case-file mascot** appears in the extension popup and blocked-site page.
- **Close tab** or **Go back** is offered on the blocked page, but tabs are not closed automatically.
- **Download-warning history**: with the browser's Downloads API, Shield reads Chrome/Edge download safety status, warns about browser-flagged dangerous downloads and cautious executable/script types, and shows an animated file mascot on the website tab when a download finding is made.
- **Optional cancellation**: after explicit opt-in, Shield can attempt to cancel downloads the browser flags as dangerous, or that originate from a user-blacklisted website. This is not guaranteed to intercept them before data is received, does not delete existing downloaded files, and does not independently analyze content.
- **Download evidence** is kept locally (filename, website hostname, browser flag, and warning reason). No full browsing history or file content is uploaded.
- The blacklist and recent review history are stored locally using browser extension storage. No browsing-history uploading or remote threat intelligence is currently implemented.

Because the optional blacklist redirects navigations on user-selected sites, the extension requests **website host permissions** for HTTP and HTTPS sites. Its Downloads permission reads browser download metadata and download-risk statuses; review this permission carefully. Review these permissions before installation.

#### Load Shield in Chrome or Edge
1. Download the **Case Closed Shield unpacked** ZIP from [the extension workflow's latest successful run](https://github.com/ahmirgrahams-gif/Case_closed/actions/workflows/shield.yml).
2. Extract the inner ZIP into a new folder. Its root must contain `manifest.json`.
3. In Chrome, open `chrome://extensions`; in Edge, open `edge://extensions`.
4. Enable **Developer mode**, select **Load unpacked**, and select the extracted extension folder.
5. Click the Shield toolbar icon to toggle tracker rules or manage your own blacklist.

This is an **unpublished developer build**. It uses browser-provided danger flags rather than independent malware intelligence. It has not been independently tested against real phishing or malware campaigns and should not be described as antivirus protection. The five domains are not a comprehensive tracker list.

### Product website
The independent product website lives in [site/index.html](site/index.html). It contains an animated mascot, a clear explanation of real versus planned protection, Windows/Mac review-build and Shield project links, and a version timeline.

The website is deployed by [Deploy Case Closed AI Demo](.github/workflows/pages.yml), which publishes `site/` to GitHub Pages. The repository owner must enable **Settings → Pages → Build and deployment → GitHub Actions** for the initial deployment. After a successful deployment the expected address is:

https://ahmirgrahams-gif.github.io/Case_closed/

If deployment has not succeeded, the repository source exists but the public website may not yet be live.

## Windows download

See [Download the app — latest available Windows build](#download-the-app--latest-available-windows-build) above for the current review-build download instructions and the published-releases link.

## Developer workflow

```bash
npm install
npm test
npx playwright install chromium
npm run test:ui
npm start
```

Build the Windows installer on Windows (or through GitHub Actions):

```bash
npm run build:win
```

Build the universal Mac app on macOS, then launch the packaged smoke test:

```bash
npm run build:mac
npm run test:mac -- "dist/mac-universal/Case Closed AI.app/Contents/MacOS/Case Closed AI"
```

Mac builds use an explicit ad-hoc signing hook for review. Public distribution needs a publisher-managed Developer ID/notarization process. Generated installer artwork comes from `npm run icons`; the editable icon is `assets/case-closed-mark.svg`.

Project layout:

- `index.html`: desktop review UI, casebook, animated board.
- `src/offline-investigator.js`: explicit symptom classification, conditional follow-up questions, evidence-aware explanations.
- `desktop/`: Electron main/preload, native diagnostics, Defender integration, file review, tray monitor, mascot and unchanged opening splash.
- `browser-extension/`: Manifest V3 companion extension, tracker rules, blacklist and warning page.
- `site/`: product website.
- `test/`, `test-ui/`: regression/unit/UI tests.
- `CHANGELOG.md`: full update log.
- `.github/workflows/`: Windows installer, universal Mac build with both architecture smoke tests, website deployment, extension packaging, CI checks.

## Security boundaries

- Windows Defender remains the malware scanner. Case Closed AI reads its findings and can request an official Defender Quick Scan, but does **not** independently certify files or systems as clean.
- Background checks run only while the installed app process runs. Leaving the main window open is unnecessary while its tray process remains active; **Quit** stops it.
- No permanent automatic file deletion. Removal requires choosing and reviewing a file, then confirming a move to Recycle Bin; protected system/program locations are blocked. The v0.6 review vault offers a separate user-confirmed hold-and-restore workflow, but does not guarantee malware isolation.
- Symptom descriptions and case history can contain personal information, and are saved in local browser/app storage **without encryption**. Don't include credentials or sensitive data.
- The earlier developer API-key integration remains in `desktop/investigator.cjs` as unused internal prototype code. v0.7's offline investigation does not depend on it.
- Chrome/Edge extension host access is broad to support redirect rules, and the Downloads permission can read download metadata. Both need privacy and security review before any public-store release.

## Release notes

See [CHANGELOG.md](CHANGELOG.md).
