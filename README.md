# Case Closed AI — Investigate. Explain. Protect.

Case Closed AI is an **early Windows troubleshooting and privacy product**, with a desktop investigation desk, an experimental browser companion (**Case Closed Shield**), and a product website.

**Status: v0.5.0 public review build; not a certified antivirus product. Keep Microsoft Defender enabled.**

## Get the Windows app

1. Open [Windows build workflow](https://github.com/ahmirgrahams-gif/Case_closed/actions/workflows/windows-review.yml).
2. Select the **latest successful** run.
3. Download the `CaseClosedAI-Windows-review-unsigned` artifact and extract it.
4. Run `CaseClosedAI-0.5.0-Setup.exe`, if present in that build.
5. Use desktop or Start menu shortcuts. The startup case-folder animation remains unchanged.

The installer is unsigned, so Windows SmartScreen may show an unknown-publisher warning. Do not disable security protections. We have not yet independently tested all installed Windows behaviors on a customer device.

## Desktop investigations: no API key

Choose **Open a case**. Type any symptom in your own words, or choose a suggested starting point. The app's built-in **offline rule-based** investigator chooses a question path using detected phrases and your subsequent answers. It then shows:

- What you reported and any OS measurements explicitly attached
- A **tentative**, specific explanation of likely causes and why that possibility was selected
- Clear, reversible suggested checks, with no automatic configuration changes
- How to reproduce and verify the original problem
- A user-confirmed casebook entry, marked unresolved if the problem persists

It **does not** use a live LLM, nor does it understand arbitrary symptoms as broadly as a hosted model. Unrecognized issues follow a general diagnostic path; no fabricated certainty or device readings.

### Existing Windows protection integrations

The desktop app can read CPU, RAM, storage, firewall and Defender state; request a user-approved Microsoft Defender Quick Scan; inspect historical detections where permitted; and let you review a selected file's metadata and SHA-256. It does not contain a replacement malware detection engine.

A selected ordinary file outside protected system paths can be moved to the **Recycle Bin only after a native confirmation dialog**. No automatic deletion. The background monitor periodically checks basic device conditions while the tray app is running and can display the animated walking file-character alert for new findings.

## Case Closed Shield browser companion

**Preview feature. Not yet in any browser store.** The initial extension uses browser-supported declarative network rules. The included rules block requests to **five specific third-party tracker domains**; the user can turn them off. Users can also blacklist their own website domains and see an explanatory warning instead of navigating to those domains.

**It does not yet detect unknown malicious websites, scan downloaded executables, inspect page content with AI, or verify tracker coverage at production scale.** It never claims a personally blocked domain is malware.

### Developer installation for Chrome or Edge

1. Download the `CaseClosedShield-extension-v0.5.0` ZIP artifact from a successful [Windows build run](https://github.com/ahmirgrahams-gif/Case_closed/actions/workflows/windows-review.yml), and extract it.
2. Extract the inner extension ZIP if present, until you have a directory containing `manifest.json`.
3. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
4. Enable **Developer mode** for local testing, then select **Load unpacked** and choose the `browser-extension` directory.
5. Open the Shield popup to review tracker controls, the blacklist, and the character mascot.

This is a developer preview, not an endorsed extension-store release. Review its source and permissions before installing.

## Website

Website source: [docs/index.html](docs/index.html). Once GitHub Pages is configured to use the repository's **GitHub Actions** deployment workflow, the site target is:

https://ahmirgrahams-gif.github.io/Case_closed/

If Pages is not enabled in Settings → Pages, the workflow may fail and this link will not yet be live. The website displays a review release, gives links to GitHub Actions artifacts, shows the file mascot and an animated investigation board, and points to this release history.

## Build locally

Node.js 22 is used in the CI workflow:

```bash
npm install
npm test
npm run test:ui
npm start
```

`npm run test:ui` requires Playwright Chromium (`npx playwright install chromium`). Windows installer build: `npm run build:win`.

The source is split between `src/offline-investigator.js` (no-key case rules), `desktop/` (privileged OS integration), `browser-extension/` (privacy companion), `docs/` (website), and `test/` / `test-ui/`.

## Safety and privacy

Case notes live in local app storage. Do not enter passwords or sensitive data. The browser shield uses local rules and a local blacklist rather than sending browsing history to an app server. The desktop's optional internet connectivity test contacts the disclosed example and Microsoft endpoints only when selected.

**Never disable Microsoft Defender** to run Case Closed AI. Windows-level real-time antivirus replacement requires separate system engineering, security testing, code signing and independent detection benchmarking. This prototype does not claim parity with Defender.

See [CHANGELOG.md](CHANGELOG.md) for exact release notes and technical limitations.
