# Case Closed AI — five-minute Demo Day rehearsal

**Build:** 0.13.0. **Audience:** IT students, newer help-desk technicians, and school IT staff. **Purpose:** help someone choose a useful next check and leave a case another technician can understand.

Opening line: “Case Closed guides a beginner through a computer problem and records the evidence, work, and outcome. Our answers change the likely cause and the next check.”

## Before the clock starts

Use the installed app on the actual demo laptop. Open **Home**, then **Start five-minute demo**. This uses the real monitor investigation; it does not supply answers, a successful repair, or verification.

Have an external monitor and its normal cable available. A safe example is a spare monitor showing “no signal” because its selected input does not match the connected port. Describe a deliberately prepared setup as a **controlled demonstration**. Keep the laptop's own presentation screen usable.

If no fault can be reproduced safely, demonstrate the guide and save an **open case** with that limitation. Never report a repaired cable, successful retest, or physical check that did not happen. Placeholder examples are prompts, not case evidence.

## Five-minute run

| Time | Show or do | Say or explain |
|---|---|---|
| **0:00–0:25** | Show Home and start the demo. | Use the opening line. Explain who would use it and why a useful handoff matters. |
| **0:25–1:10** | Start with **Monitor says no signal**. Answer all three questions from observations. | Choose **Not tested yet** if no comparison has happened. Explain why the monitor's power, the computer's power, and a display comparison are different clues. |
| **1:10–1:50** | Show the likely cause, reason, and leading check. Point to the six stages. | **IT fact 1:** a powered monitor can still receive no video signal. A controlled cable swap that restores the image points toward the original cable/connection; absent power leads to power checks first. |
| **1:50–2:35** | Perform one safe, relevant check. For the prepared input example, keep the computer and cable unchanged and select the input matching the connected port. Record exactly what appeared. | **IT fact 2:** changing one variable makes the result more useful. State what stayed the same, what changed, and whether the picture returned. Record a failed check just as honestly. |
| **2:35–3:30** | Enter the theory-test result and the plan or fix. Mark only the suggested check actually performed and enter its result. | Distinguish what the app suggested from what the person actually tried. The six suggested checks are actions to choose from, not six required repairs. |
| **3:30–4:20** | Retest the original symptom. Complete only verification tasks actually performed and describe the observed retest. | **IT fact 3:** verification tests the original task again, including the listed restart/stability checks. If those cannot be completed, save the case open with the next action. |
| **4:20–4:45** | Choose **Save resolved case** or **Save open case**, then **View saved case** to open Casebook. | Show the problem, readable answers, likely cause, attempted action/result, and verification or open reason. Expand the six-stage record. |
| **4:45–5:00** | Finish on the saved case. | “Another technician can see what happened and what still needs checking.” Explain one limitation: the hardware outcome is reported by the user; the app does not independently certify a repair. |

Keep optional AI, device scans, Shield, file tools, and installation out of this timed walkthrough. Rehearse a restart/retest beforehand so the timing is realistic. If the equipment needs longer, show the honest open outcome within five minutes.

## Six troubleshooting stages, in order

The stage names match the app's [workflow definitions](https://github.com/ahmirgrahams-gif/Case_closed/blob/main/src/case-workflow.js):

1. **Identify the problem** — symptom and three readable answers.
2. **Establish a theory of probable cause** — likely cause, reasoning, and alternatives.
3. **Test the theory to determine the cause** — a targeted comparison and its result.
4. **Establish a plan of action and implement the solution** — the plan, actual actions, and results.
5. **Verify full system functionality and implement preventive measures, if applicable** — symptom retest, verification tasks, and relevant prevention.
6. **Document findings, actions, and outcomes** — a saved resolved or open case.

A resolved case requires a recorded theory-test result, plan/fix, at least one attempted action with its result, every verification task, and a written retest observation. An open case needs a specific reason or next action; any action marked attempted still needs its result. The app validates these records but cannot establish that a person performed them.

The [display guide](https://github.com/ahmirgrahams-gif/Case_closed/blob/main/src/hardware-investigation.js) implements the three IT facts above. The methodology reference and six hardware scenarios are in [hardware-validation.md](https://github.com/ahmirgrahams-gif/Case_closed/blob/main/docs/hardware-validation.md). Compare the stage wording with the class handout before presenting.

## Each teammate: contribution and judge practice

Fill this in with real work. Each person should explain their component, show one behavior it changes, name the evidence they checked, and acknowledge one limitation. Practice without AI or another teammate supplying the answer.

| Teammate | Actual contribution and evidence | Judge question to practice |
|---|---|---|
| — | — | Why does a successful cable comparison change the first check? |
| — | — | Which observations come from a person, and which come from a device scan? |
| — | — | Why can this case be saved open but not resolved yet? |
| — | — | What can the next technician learn from the saved record? |

Also practice: “What happens without internet or AI?” The guided case and local Casebook work without a model. To demonstrate answer-dependent behavior on request, open a second monitor case with **No power or menu**, **No power**, and **Not tested yet**. Compare its power-first advice with the display path. Identify these as scenario answers if they are not current observations.

## Actual demo-laptop sign-off

Record **build/commit, laptop, operating system, tester, date, and observed results**. Leave unchecked items pending.

- [ ] Install and launch the 0.13.0 build for this laptop; confirm the original startup is smooth and text is readable on the presentation display.
- [ ] Time the full monitor walkthrough on the real equipment and record the outcome that happened.
- [ ] Confirm cable-restored and no-power answers produce different causes and useful leading checks.
- [ ] Run all six hardware scenarios by typing and shortcuts, using the linked log. Keep synthetic tests distinct from physical repairs.
- [ ] Save, restart the app, reopen Casebook, and inspect the exported ticket for the complete record.
- [ ] Quit with an unfinished observation, use Resume draft, and confirm it remains unchanged. Continue a saved open case, add the actual follow-up and save its update without a duplicate.
- [ ] Rehearse without internet or an AI model. Avoid downloads or setup during the presentation.
- [ ] Have every teammate explain their contribution and answer a judge's question without AI.

**Physical rehearsal remains pending until the team records its results.** Automated passes do not complete this sign-off.
