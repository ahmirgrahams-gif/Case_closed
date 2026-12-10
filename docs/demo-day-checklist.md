# Case Closed AI — Demo Day acceptance checklist

**Audience:** IT students, newer help-desk technicians, and school IT staff who want consistent investigations and useful handoffs. **Positioning:** a guided troubleshooting and case-documentation prototype. Suggested causes and user-entered verification remain observations to review, not an independent hardware diagnosis.

## Live demo: monitor says no signal

Use the actual Windows demo laptop and the new installer. Record its version and commit in the sign-off log. Demonstrate only observations you actually made; if using a prepared training scenario, identify it as a simulation.

1. Open **Open a case** and type **Monitor says no signal**.
2. Answer that the monitor's menu works and the computer powers on. For the third answer, select **A different cable restored the picture** only if changing the cable, while keeping the same PC, monitor and selected input, actually restored it.
3. Show how the likely cause and first check focus on the original cable or cable connection. Explain the competing causes and why the reported substitution narrows them.
4. Walk through the six methodology sections in order: identify; form a cause theory; test it; plan and implement; verify and prevent; document. The six suggested checks are practical actions within this process.
5. Under the theory-test section, record what was compared and what happened. Under the plan section, record the intended fix. Mark only the checks actually performed, and write the observed result for each marked check.
6. Retest the original monitor after the fix. Complete verification checkboxes only after doing their tasks, and describe the observed retest. A resolved case requires those details. If the fault remains or testing cannot continue, enter a specific reason to keep the case open.
7. Save the case, reopen **Casebook**, and show the original complaint, readable diagnostic answers, likely cause, actual attempts and their results, verification or open reason, and the six stage records. Restart the app and confirm the record persists.
8. Export the saved ticket, open it, and confirm the same details are present. Review the content before displaying or sharing it.
9. Start another monitor case and report **no power** for both devices. Confirm that the cause and next checks change to the power path. Explain why cable/graphics troubleshooting waits until the devices have power.

## Six hardware scenarios

Run every scenario from both a typed symptom and its shortcut. The answer combinations, expected branches and automation log are in [hardware-validation.md](hardware-validation.md). They cover desktop power, laptop charging, RAM/POST, SATA HDD detection, NVMe SSD visibility, and display-cable substitution. An additional USB test covers external-drive guidance.

The automated browser tests simulate native integrations. Record physical laptop results separately; do not describe a simulated successful test as a real hardware repair.

## Three IT facts the team should explain

1. **Startup and operating-system failures are different.** A fault before the operating system starts calls for power and model-specific POST observations before Windows driver changes. The app's RAM and power guides should demonstrate this distinction.
2. **Firmware detection helps narrow a missing drive.** A drive visible to firmware but missing from Windows calls for disk/controller visibility checks. Unbacked-up data changes the risk of further operations; the guide must not imply that initialization or formatting is a safe first step.
3. **A substitution needs controlled variables.** A new cable on the same PC, monitor and input provides different evidence from replacing the whole monitor. “No signal” alone does not establish a graphics-card failure.

These explanations correspond to the implemented checks in [hardware-investigation.js](../src/hardware-investigation.js). The process reference is the CompTIA-authored A+ objectives document linked in [hardware-validation.md](hardware-validation.md). Compare the wording with the class handout before sign-off.

## Team ownership and judge practice

Every contributor should state their component, show one behavior it changes, name a test or observation they used, and explain one remaining limitation. Fill this table with the team's real contributions; do not invent ownership based on who presents a screen.

| Teammate | Contribution | Evidence they can show | Judge question to practice |
|---|---|---|---|
| — | — | — | Why does changing an answer change the next check? |
| — | — | — | What is measured by the device, and what is reported by a person? |
| — | — | — | What must be recorded before a case can be resolved? |
| — | — | — | How can another technician understand an open case? |

Practice without AI assistance. Other useful questions: What happens without internet or Ollama? What keeps unbacked-up drive data safe? What information is sent to optional hosted AI? Which parts of testing simulate Windows? What evidence would show that the app saves a technician time?

## Demo-laptop sign-off

- [ ] Record the installer version, commit, device, Windows version, tester and date.
- [ ] Install and launch the actual Windows build.
- [ ] Exercise the six hardware scenarios by typing and through shortcuts.
- [ ] Verify the monitor cable and no-power branches show different useful next actions.
- [ ] Record actual test results; save a verified case or an honest open reason.
- [ ] Restart the installed app, reopen the saved record, export it and inspect the complete ticket.
- [ ] Check real scan behavior separately from the guided symptoms and synthetic test results.
- [ ] Rehearse the offline guided flow; test optional AI/Shield only if they will be shown.
- [ ] Confirm the original symptom was retested before claiming a repair.
- [ ] Have each teammate answer a judge's question without AI or prompting.

**Sign-off remains pending until the team completes and records the physical rehearsal.**
