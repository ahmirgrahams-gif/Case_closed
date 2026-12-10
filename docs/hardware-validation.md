# Hardware investigation validation

This log distinguishes automated application checks from physical troubleshooting. The scenarios below use synthetic answers. Passing them demonstrates that the app accepts the input, follows the intended branch, and records information correctly; it does not prove a computer was repaired.

**Current regression status — 0.13.0:** all six scenarios below still pass through typing and shortcuts in the **54/54 Chromium UI tests on Windows and Linux**, alongside **165/165 unit/state tests**. The newer build also tests the actual installed Windows app, packaged Intel Mac app, unfinished-draft recovery and continued open cases. See [reliability-validation.md](reliability-validation.md) and [macos-validation.md](macos-validation.md) for source commit, run links, native results and current limits. The 0.10.0 execution record below is retained as the original hardware acceptance log; it is not the current download version.

## Candidate and execution record

- Version: **0.10.0**, December 10, 2026. Tested commit: [`478cb83d17448289743a18b57676b8559547e5bd`](https://github.com/ahmirgrahams-gif/Case_closed/commit/478cb83d17448289743a18b57676b8559547e5bd).
- Application regression command: `npm run test:ui`.
- Targeted hardware command: `npx playwright test --grep 'IT-0|monitor without power|USB storage|case cannot be saved|resolved monitor|original three readable|optional AI cannot'`.
- Local unit and renderer-state execution: **128/128 tests passed** using `npm test`.
- Hosted Ubuntu validation: **passed**, with **128/128 unit/state tests** and **38/38 Chromium UI tests** (18.2 seconds for the UI suite). Evidence: [successful Validate Case Closed AI run 48633089667](https://github.com/ahmirgrahams-gif/Case_closed/actions/runs/48633089667).
- Hosted Windows validation and packaging: **passed**, with **128/128 unit/state tests**, **38/38 Chromium UI tests** (24.4 seconds), successful NSIS packaging of `CaseClosedAI-0.10.0-Setup.exe`, and bundled Shield/website verification. Evidence: [successful Windows run 48633089521](https://github.com/ahmirgrahams-gif/Case_closed/actions/runs/48633089521).
- Installer artifact: `CaseClosedAI-Windows-review-unsigned`, artifact ID `16449502332`; CI archive SHA-256 `5418f6136e0f6d3a72c0585d916315a2d35a4c3099907f558f6825162f06a5a1`.
- Local browser limitation: the installed Chromium wrapper has no browser payload, and the browser download endpoint was unavailable. The attempted local UI run did not execute application assertions. The browser passes above are from GitHub Actions; no local UI pass is claimed.
- Physical Windows installation and demo-laptop rehearsal: **not performed by the automated test runner**.
- Native device scans, Defender, extension pairing, Ollama and hosted AI responses are simulated in `test-ui/desktop-smoke.spec.cjs`. AI request-content assertions check which answers are sent; they do not rate a model's response quality.

## Six distinct scenarios, each through typing and a shortcut

| ID | Typed symptom | Shortcut | Three supplied observations | Required diagnostic behavior | Automated result |
|---|---|---|---|---|---|
| IT-01 | My PC has no power | PC will not turn on | No lights or fans; desktop; external source not yet compared | Prioritize the known-working outlet, external PSU switch and cord. | **Passed — typed + shortcut** |
| IT-02 | My laptop stopped turning on | PC will not turn on | No lights or fans; laptop; known-working outlet and compatible charger already tried | Acknowledge the completed source comparison; focus on the laptop charging path, indicators and qualified service. | **Passed — typed + shortcut** |
| IT-03 | My PC beeps after I added new RAM | RAM not detected | POST beeps; RAM recently changed; original or known-compatible module works | Prioritize new-module compatibility/seating and retain model-specific POST evidence. | **Passed — typed + shortcut** |
| IT-04 | My hard drive is missing after reboot | HDD missing | Missing from firmware; important unbacked-up data; internal SATA | Protect data and prioritize the SATA connection, power and firmware-detection path. | **Passed — typed + shortcut** |
| IT-05 | My computer does not detect my new SSD | SSD missing | Present in firmware but absent in Windows; no important files; NVMe/M.2 | Start with Windows disk/controller visibility, retaining the NVMe interface context. | **Passed — typed + shortcut** |
| IT-06 | Monitor says no signal | Monitor says no signal | Monitor menu works; PC powers on; changing only the cable restores the image | Focus on the original cable or cable connection, preserving the same monitor/input comparison. | **Passed — typed + shortcut** |

Each row has two named UI tests, for 12 entry-path checks. Each checks three-question intake, the expected cause, the leading action, branch-specific content, six ordered methodology sections and six suggested checks. These cases deliberately select different answer combinations instead of choosing the first answer for every question.

## Additional regression coverage

- A monitor/PC pair with no power gets a different cause and a power-only plan, including stopping or escalating after unsuccessful external checks.
- External USB storage receives USB cable/port/enclosure checks rather than internal SATA or M.2 reseating instructions.
- An open case needs a specific reason. Any check marked attempted needs an observed result before it can be saved.
- A resolved case needs the theory-test result, plan or fix notes, an attempted check with its result, all verification checks, and a narrative of the actual retest.
- The resolved monitor scenario saves readable answers, cause, attempted-action index and result, theory result, plan, retest observations, notes, and all six stage records. The test reloads the page, compares the stored record, and reads the downloaded saved ticket. It compares that ticket with the saved snapshot's original export.
- Optional local and hosted AI requests include the first three readable diagnostic answers and retain them when a follow-up answer is appended.
- Asking optional AI after recording an action cannot relabel that action or its verification checklist.
- The existing browser suite also checks unrelated scope refusals, navigation, first-run help, and the simulated Shield/file-review flows.

## What remains a physical acceptance task

The team must record the installer version/commit, Windows version, demo laptop, tester and date, then complete the real-device checks below. A successful CI build is a packaging result; simulated browser tests do not establish native behavior.

| Acceptance item | Tester/date | Result and evidence |
|---|---|---|
| Install and launch the newly built Windows installer | — | Not run |
| Open an actual hardware investigation using typed wording and shortcuts | — | Not run |
| Gather a real read-only device scan and review its source labels | — | Not run |
| Rehearse monitor case with a safe, controlled cable/input comparison | — | Not run |
| Save a real outcome, restart the installed app, reopen Casebook and read the exported ticket | — | Not run |
| Run the offline path without Ollama or hosted AI | — | Not run |
| If used in the demo, verify real Ollama/hosted AI and Shield pairing separately | — | Not run |
| Have one student and one technician complete an unfamiliar case without coaching; record confusion, time, and missing information | — | Not run |

## Methodology source and classroom alignment

The six-stage structure follows the A+ sequence: identify; form a theory; test; plan and implement; verify and prevent; document. The six suggested hardware checks are actions within that workflow, not replacement names for its stages.

Source: CompTIA, *A+ Core 1 220-1201 V15 Exam Objectives*, version 4.0, PDF page 3, “Troubleshooting Methodology Knowledge” ([CompTIA-authored PDF hosted by Accademia del Levante](https://www.accademiadellevante.org/wp-content/uploads/2026/04/CompTIA-A-220-1201-Exam-Objectives-4.0.pdf#page=3), reviewed December 10, 2026). That document presents the methodology as professional best practice rather than a directly tested objective. Exact wording from the class handout has not been supplied; the instructor should compare its terminology before sign-off.
