# Case Closed AI — Demo Day acceptance checklist

**Audience:** Help-desk technicians, school IT staff, field technicians and students learning troubleshooting. **Positioning:** a guided triage and ticket-documentation assistant, not an automatic repair tool or antivirus replacement.

## Live demo (monitor no signal)
1. On the actual Windows demo laptop, open the newly built Case Closed AI installer. Verify the file is from the intended GitHub Actions run; this unsigned review installer may trigger publisher warnings.
2. Open **Open a case**, type **My external monitor says no signal** (do not start only from a shortcut).
3. Answer: monitor menu works = **Yes**; computer powers on = **Yes**; known-good alternate cable/input/monitor works = **Yes**.
4. Confirm that the **first recommended action focuses on the original cable, video input or connector**. Explain that this is a hypothesis, not a proven diagnosis.
5. Observe six **labeled stages**: Identify, Protect, Isolate, Test, Apply fix, Verify. Mark a step as tried only after a real action. Enter a technician note describing exactly what was tested.
6. Complete actual verification checks only if the original monitor is working. If it is not, select **Still having the problem**, preserving the unresolved status.
7. Open **Casebook** and demonstrate the original complaint, possible cause, action attempts, verification outcome, status and notes. Export the technician ticket and read it before sharing.
8. Repeat the monitor case with **no power** to the monitor/computer. Confirm the first action changes to **external power checks** rather than blaming a display cable.

## Six distinct typed-hardware acceptance tests

| ID | Symptom typed (no starter) | Expected case |
|---|---|---|
| IT-01 | My PC beeps after I added new RAM | RAM / POST diagnostics |
| IT-02 | My laptop won't boot after upgrading RAM | RAM / compatibility |
| IT-03 | My computer does not detect my new SSD | HDD/SSD detection |
| IT-04 | My hard drive is missing after reboot | HDD/SSD detection |
| IT-05 | My external monitor says no signal | Monitor / signal |
| IT-06 | My PC will not turn on | Computer / power |

For each, verify that intake is accepted, exactly three questions are asked before showing likely causes, at least two possible causes are compared, six ordered stages appear, and the saved case can be exported. Do not claim six cases passed unless the current GitHub Actions run is green and the physical demo-laptop walkthrough is recorded.

## Three IT facts to explain without AI
1. **POST versus operating system:** if the computer does not complete power-on self-test, Windows driver changes are unlikely to address the initial hardware failure.
2. **BIOS/UEFI versus Disk Management:** if a storage drive is visible to firmware but not Windows, check operating-system disk/controller visibility before disassembling the computer or initializing a disk.
3. **Evidence versus hypothesis:** a monitor displaying "no signal" does not prove the GPU failed. Use a known-good cable/input and monitor power indications to isolate components. Never claim a repair was verified solely from an AI response.

## Team ownership and judge practice
Each contributor should state: (a) their component or test, (b) what it does, (c) how they verified it, and (d) one limitation. Practice questions include:
- Why do you ask three questions instead of instantly naming a cause?
- How do you keep a user's unbacked-up files safe?
- Which diagnostics are read-only, and which claims are only hypotheses?
- What makes the next suggested step change?
- Can the app work without Ollama or internet connectivity?
- What information stays in local storage and what could be shared with hosted AI?
- Why is the unsigned review build not equivalent to a publicly signed release?

## Demo laptop sign-off (must be performed by the team)
- [ ] Install the latest successful Windows build and record its commit SHA.
- [ ] Verify all six typed sentences above in the real app, not just automated Chromium.
- [ ] Verify both monitor branches and save/export a case.
- [ ] Confirm no console errors, missing buttons or failed downloads.
- [ ] Check Defender stays enabled; do not test risky physical faults on live hardware.
- [ ] Open exported ticket and redact personal information before showing it.
- [ ] Record a short offline demo rehearsal; verify the app still provides guided instructions without AI.
- [ ] Every teammate answers a judge question without prompting or AI support.

**Do not mark as release ready** until tests, physical-device inspection and demo rehearsal have been completed.
