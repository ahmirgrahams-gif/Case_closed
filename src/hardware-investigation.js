(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) module.exports = factory;
  if (root && root.CaseClosedOffline) root.CaseClosedOffline = factory(root.CaseClosedOffline);
})(typeof globalThis !== "undefined" ? globalThis : null, function (base) {
  "use strict";
  const question = (id, text, choices) => ({
    id, text, why: "This observation helps choose the next check; it does not prove a component has failed.",
    choices: choices.map(([value, label]) => ({ value, label }))
  });
  const normalize = value => String(value || "").normalize("NFKC").replace(/[‘’ʼ]/g, "'").replace(/[‐‑‒–—]/g, "-").replace(/\s+/g, " ").trim();
  const electricalStop = "Stop for smoke, sparks, burning smells, liquid damage, exposed wiring or a swollen battery. Unplug only if safe and seek qualified service; never open a power supply.";
  const memoryIsolation = "Shut down, switch off the external PSU switch if present, unplug the computer and disconnect peripherals before touching RAM. For an internal laptop battery, follow the model's service instructions; do not open a sealed or warranty-restricted device. Follow the manufacturer's ESD precautions.";
  const displayVerification = [
    "Confirm the expected image appears on the intended monitor and input; record any replacement part.",
    "Restart and verify the image persists without repeating the original problem."
  ];

  function ramGuide(session) {
    const a = session.answers;
    const changed = a.change === "yes";
    const history = changed
      ? "Compare the newly installed RAM's type, capacity, speed and required slot arrangement with the computer maker's supported specifications. Keep the original module configuration recorded."
      : a.change === "no"
        ? "No RAM change was reported. Record the last working configuration and check whether BIOS/UEFI still lists the expected installed memory before assuming an upgrade compatibility problem."
        : "Confirm the exact computer model and whether anyone changed the RAM or BIOS settings. Until that history is known, compare the installed module labels with the manufacturer's supported specifications.";
    let title, lead;
    if (a.boot === "no_power") {
      title = "Power must be restored before RAM testing";
      lead = "There are no lights or fans. Check a known-working outlet, the approved charger or external PSU switch and the external power cord first. If power stays absent, stop and seek model-specific service before reseating RAM. " + electricalStop;
    } else if (a.test === "yes") {
      title = changed ? "New RAM compatibility or seating issue" : "RAM module or slot difference";
      lead = "The original or known-compatible RAM works. Keep that working configuration recorded and compare the suspect module's compatibility, seating and slot; a working comparison does not yet prove the new module is defective.";
    } else if (a.boot === "beeps") {
      title = changed ? "POST fault after a RAM change" : "POST diagnostic code needs identification";
      lead = "Record the exact beep count or diagnostic-light pattern and the computer model. Match it to the manufacturer's POST code chart before treating it as a confirmed RAM failure.";
    } else if (a.boot === "boots") {
      title = "Installed memory visibility or configuration issue";
      lead = "Windows starts: compare installed RAM reported by BIOS/UEFI with installed and usable memory in Windows Task Manager. Record any hardware-reserved amount before opening the case.";
    } else {
      title = a.test === "no" ? "Memory, slot or another POST fault remains" : "RAM seating, compatibility or POST fault";
      lead = "Lights or fans do not prove POST completed. Record any motherboard diagnostic indicator and whether the manufacturer startup screen ever appears; compare it with the model's official diagnostic guide.";
    }
    const comparison = a.test === "yes"
      ? "With power isolated, change only one module or approved slot at a time from the recorded working configuration. If only the suspect module fails in the same supported slot, document that controlled result before replacing it."
      : a.test === "no"
        ? "The original/known-compatible module also failed. Do not keep repeating the same substitution: record the tested module and slot, check the model's POST chart and arrange diagnostics for the slot, motherboard or another startup fault."
        : "If the manufacturer permits it, test one known-compatible RAM module in the recommended slot, with power isolated before each change. Record the module/slot combination and whether POST succeeds; seek help if no safe comparison is available.";
    const bootCheck = a.boot === "boots"
      ? "After a safe change, compare BIOS/UEFI installed memory with Windows installed/usable memory again; investigate an OS or firmware limit if BIOS sees the full amount."
      : a.boot === "beeps"
        ? "After a safe change, repeat one startup and record whether the same POST beep/light pattern returns, then check the installed memory amount if startup succeeds."
        : "After a safe change, repeat startup and record whether POST completes and BIOS/UEFI and Windows show the expected RAM.";
    const steps = a.boot === "no_power" ? [
      lead,
      "With external power disconnected, check that the approved adapter or desktop power cord is seated; do not open a PSU or probe live connectors.",
      history,
      "Record which external power checks were completed and whether the original/known-compatible RAM had worked before power was lost. Do not attempt an internal RAM change while power isolation is uncertain.",
      "If no power returns after safe external checks, stop this investigation and arrange qualified service. If power returns but POST still fails, start a RAM/POST investigation with the new observation.",
      "Keep the case open until normal startup and the expected installed memory are both verified; save the failed power checks for the technician."
    ] : [lead, memoryIsolation + " " + electricalStop, history,
      "Only on a user-serviceable computer, follow the model's memory-access procedure and reseat the RAM until the required latches engage. Do not force it or touch the contacts; stop if the module or slot is incompatible.",
      comparison, bootCheck + " If the fault persists, stop and save the observations for qualified hardware diagnostics."];
    return {
      title, reason: (a.boot === "no_power" ? "Current lack of power takes priority over any earlier working-RAM comparison; record when that comparison succeeded. " : "") + [
        a.test === "yes" ? "A working original/known-compatible module narrows the investigation to differences in module, seating or slot." : a.test === "no" ? "A known-compatible comparison did not restore operation, so one bad new module is not established." : "No known-compatible RAM comparison has been completed.",
        changed ? "The fault followed a RAM change." : a.change === "no" ? "There was no reported RAM change." : "The change history is still unknown.",
        a.boot === "beeps" ? "Beep patterns are model-specific POST evidence, not a universal RAM diagnosis." : a.boot === "boots" ? "A running operating system makes installed-versus-usable memory a useful distinction." : a.boot === "no_power" ? "Absent power takes priority over memory changes." : "Fans/lights without a startup screen leave other POST faults possible."
      ].join(" "),
      alternatives: a.boot === "no_power" ? ["Outlet, approved adapter, external switch or power-cord problem", "Internal power fault requiring qualified service"] : a.test === "yes" ? ["Unsupported or poorly seated suspect RAM module", "A slot or configuration difference between the compared setups"] : ["RAM seating, module compatibility or module failure", "Memory slot, motherboard or another model-specific POST fault"],
      steps, verification: ["Confirm BIOS/UEFI and Windows report the expected installed RAM.", "Restart twice and check that the original memory/startup symptom does not return."],
      theoryTest: a.boot === "no_power" ? "Test safe external power first; if lights/fans remain absent, stop and escalate rather than testing RAM internally." : comparison,
      prevention: "Keep the model's supported-RAM specification and the final module/slot configuration with the case; use that specification for future upgrades."
    };
  }

  function displayGuide(session) {
    const a = session.answers;
    const computerOff = a.computer === "no", screenOff = a.screen === "no";
    if (computerOff || screenOff) {
      const affected = computerOff && screenOff ? "both the computer and monitor" : computerOff ? "the computer" : "the monitor";
      return {
        title: computerOff && screenOff ? "Both devices lack power" : computerOff ? "Computer power delivery needs checking" : "Monitor power delivery needs checking",
        reason: "The user reported no power for " + affected + ". Restore safe power before investigating a video signal. A previous display substitution cannot establish the current power state.",
        alternatives: ["Outlet, power strip, approved adapter or external power-cord issue", "Internal power fault in the affected device requiring qualified service"],
        steps: [
          "Start with power for " + affected + ": check the accessible power switch, approved adapter and a known-working wall outlet. " + electricalStop,
          "Disconnect external power before inspecting or reseating accessible power leads. Confirm each adapter is specified for that device; never swap an incompatible charger or open a power supply.",
          "Test one device at a time on the known-working outlet with its approved power lead. Record which device shows a power indicator and which remains unresponsive.",
          computerOff ? "For the computer, disconnect unnecessary external peripherals with power unplugged, reconnect the approved source and attempt one normal start. Record lights, fans and any diagnostic pattern." : "For the monitor, attempt one normal power-on and open its own on-screen menu. Record whether its power light and menu return.",
          "If power remains absent after those safe external checks, stop and arrange qualified service; keep the case open. If power returns but no signal remains, begin a display investigation with that new observation before changing video parts.",
          "Only after both devices power on, check the intended image and repeat a normal shutdown/start. Save which power change worked, or why the case remains open."
        ],
        verification: displayVerification,
        theoryTest: "Check each affected device on a known-working outlet using its approved power source. A device that still has no power needs service before any display-cable diagnosis.",
        prevention: "Record the approved power adapters and the working outlet/power-strip arrangement; replace damaged power leads through the equipment owner or technician."
      };
    }
    const powerConfirmation = a.screen === "unknown" || a.computer === "unsure"
      ? "Power observations are incomplete: confirm the monitor's own menu and the computer's normal power/startup indicators before attributing the fault to a cable or graphics card."
      : "Keep the same powered-on computer and monitor for comparisons, and record whether a manufacturer startup image appears before Windows.";
    const isolate = "Before changing physical video connections, turn off and unplug the computer and monitor. Inspect the video cable and ports for damage, reseat firmly without forcing connectors, and stop for electrical damage.";
    const plans = {
      cable: {
        title: "Original display cable or cable connection",
        reason: "A different cable restored an image. The original cable or its connection is a stronger suspect only if the monitor, selected input and computer output stayed the same.",
        alternatives: ["Damaged or unsuitable original video cable", "Loose connection or a changed input/output during the comparison"],
        steps: [
          "A different cable restored the picture: confirm the same monitor, input and computer output were used, with only the cable changed. Record both cable labels before replacing a part.",
          powerConfirmation, isolate,
          "Use the known-good cable rated for the required connection and display mode. Replace the original only when the controlled comparison supports a cable fault; avoid changing graphics drivers for a cable-only result.",
          "Confirm the expected image and display mode on the intended monitor/input; record the actual cable or connector correction made.",
          "Restart and verify the image remains stable. If it fails with the known-good cable too, keep the case open and investigate the input, monitor or computer output with the new evidence."
        ],
        theoryTest: "Hold the monitor, input and computer output constant and change only the video cable. A picture with the replacement but not the original supports the original cable/connection theory.",
        prevention: "Use a correctly rated replacement cable, avoid tight bends or connector strain, and label the working monitor input."
      },
      input: {
        title: "Incorrect monitor input selection",
        reason: "Selecting the correct monitor input restored the image without establishing a cable or graphics-hardware failure.",
        alternatives: ["Monitor was listening to a different physical input", "Automatic input switching or an intermittent connection changed the observed result"],
        steps: [
          "The picture returned after selecting the correct input. Match the on-screen input name to the physical port and record the working selection.",
          powerConfirmation, isolate,
          "Keep the verified input selected; if the monitor supports a preferred input, use its documented setting so automatic source switching does not hide the working connection.",
          "Repeat the original activity using the same cable and output. If the image drops again, record the selected input at that moment before replacing hardware.",
          "Restart the computer and monitor and confirm the correct input and expected image persist; otherwise save the remaining symptom as an open case."
        ],
        theoryTest: "Keep the cable and computer output unchanged and select the input matching the connected monitor port. A repeatable image on that input supports an input-selection cause.",
        prevention: "Label the working monitor port/input and document any preferred-input setting."
      },
      monitor: {
        title: "Original monitor or its input needs isolation",
        reason: "A different monitor works. This points toward the original monitor or its input only when the cable and computer output were kept constant.",
        alternatives: ["Original monitor input, settings or internal display fault", "A cable, adapter or output difference introduced during the monitor swap"],
        steps: [
          "A different monitor works: confirm the same cable and computer output were used, then record which monitor displayed the startup image.",
          powerConfirmation,
          "On the original monitor, select the input matching the connected port and confirm its own menu works; record any error or power-indicator pattern.",
          isolate + " If a safe comparison is available, test the original monitor with a known-working device and the same known-good cable.",
          "If the original monitor alone still fails, stop replacing computer components and arrange monitor service or an approved replacement. Record any unresolved differences between the test setups.",
          "Verify the intended working monitor/input through a restart; document whether a replacement monitor is the final solution."
        ],
        theoryTest: "Keep the cable and computer output fixed, compare the original monitor with the known-working monitor, and check the original monitor's input/menu before attributing failure to it.",
        prevention: "Document the final monitor, input and cable combination; use the monitor maker's supported settings."
      },
      no: {
        title: "Display output or startup fault needs isolation",
        reason: "The tested display substitutions did not restore an image. That leaves the computer's output/POST state and the actual test combinations to investigate; it does not prove a GPU failed.",
        alternatives: ["Computer POST or graphics-output problem", "An unisolated input, adapter or monitor problem shared by the attempted tests"],
        steps: [
          "No tested combination worked. Record the exact cable, monitor and output used for each test, and check whether a manufacturer startup screen or model-specific POST light/beep appears before Windows.",
          powerConfirmation, isolate,
          "Use the maker's documentation to confirm the correct graphics output, especially on a computer with a dedicated GPU. Test one documented output with a known-working monitor/cable, without repeatedly changing several variables.",
          "If there is still no startup image, match the diagnostic pattern to the exact model's support guide and arrange qualified hardware diagnostics; do not reset firmware blindly.",
          "Keep the case open until the intended image and a restart are verified. Save the failed combinations and any POST code for the next technician."
        ],
        theoryTest: "Compare one documented computer output with a known-working monitor and cable, then record whether POST produces an image or a model-specific fault code.",
        prevention: "Keep the confirmed working cable/input/output combination and any model-specific POST reference in the case."
      },
      untested: {
        title: "Display input or cable fault needs a controlled test",
        reason: "No known-good display comparison has been completed. An input or cable issue is plausible, but a monitor, output or POST fault is still possible.",
        alternatives: ["Incorrect input or loose/unsuitable video cable", "Monitor, computer output or POST failure"],
        steps: [
          "No substitution has been tested. Select the monitor input matching the connected port and record whether that alone restores the picture.",
          powerConfirmation, isolate,
          "If needed, change only the video cable to a known-good compatible one while keeping the same monitor, input and computer output. Record whether the picture returns.",
          "If that fails, compare one known-working monitor or device at a time and record the exact result. If no startup image appears, consult the model's POST diagnostic guide rather than guessing at Windows drivers.",
          "Repeat the original display task and restart after any correction. If no safe comparison is available or no image returns, save the case open and seek qualified support."
        ],
        theoryTest: "Check the selected input, then change only the cable while holding the monitor and computer output constant; record which single change restores the image.",
        prevention: "Once a working setup is verified, label its input and cable and avoid connector strain."
      }
    };
    return { ...(plans[a.comparison] || plans.untested), verification: displayVerification };
  }

  // Apple references for the Mac storage path:
  // https://support.apple.com/guide/disk-utility/dskud6b39edb/mac (devices vs volumes)
  // https://support.apple.com/guide/disk-utility/dskutl1027/mac (mount an existing volume)
  // https://support.apple.com/guide/mac-help/mchlf779ae93/mac (connections and System Information)
  // https://support.apple.com/guide/mac-help/mchlp1039/mac (Finder visibility)
  // https://support.apple.com/102282 (accessory approval on Apple silicon laptops)
  // https://support.apple.com/102611 (backup before repair; service when a device remains absent)
  function macDriveGuide(session) {
    const a=session.answers,protect=a.data!=="no",external=a.hardware==="usb"||a.hardware==="thunderbolt";
    const connection=a.hardware==="usb"?"USB":a.hardware==="thunderbolt"?"Thunderbolt":a.hardware==="internal"?"internal":"unidentified";
    const dataRule=a.data==="yes"
      ? "Important unbacked-up files were reported. Avoid writes, First Aid, initialization, erasing and partition changes until the data is protected or a recovery specialist advises the next action."
      : a.data==="unknown"
        ? "The drive's contents and backup status are unknown. Treat it as containing important files; do not write, run First Aid, initialize, erase or repartition until the owner confirms the data is protected."
        : "No important files were reported. Confirm the exact disk identity and ownership before any change; a missing drive does not justify erasing or initializing it.";
    const diskView="Open Disk Utility from Applications > Utilities, choose View > Show All Devices, and record the disk model, capacity, volumes and mount status. Inspect only; do not choose Erase, Partition or Initialize.";
    const systemView="Hold Option and choose Apple menu > System Information. Inspect the matching USB, Thunderbolt or storage entry under Hardware and record the device/enclosure name. An enclosure appearing there does not prove that its disk or files are readable.";
    const internal="Record the exact Mac model, chip and storage configuration. Do not open the Mac or reseat integrated storage or memory. Use Apple's model-specific service guidance; if internal storage remains absent, arrange Apple or qualified service. If macOS cannot start, follow the model's macOS Recovery instructions to inspect Disk Utility without erasing or reinstalling.";
    const internalHistory="Record the last successful macOS startup, any startup symbol/error and whether the problem followed a repair or update. Keep that history for model-specific service; do not open the Mac or reseat integrated storage or memory.";
    const identifyConnection="Identify the Mac model, drive/enclosure model and whether storage is internal, USB or Thunderbolt before changing connections. Connector shape alone does not identify the protocol. Use the documented compatible cable/port; do not open the Mac or enclosure.";
    const physical=external
      ? "Safely eject any mounted volume before disconnecting. Check the enclosure's specified power source and use a known-working "+connection+" data cable with a compatible Mac port, directly instead of through a hub. Change one cable or port at a time and record detection. A USB-C-shaped connector alone does not establish "+connection+" compatibility."
      : a.hardware==="internal"?internalHistory:identifyConnection;
    const preserve=protect
      ? "Preserve the available observations. Do not repeat reconnect, mount or repair attempts on a drive holding unprotected or uncertain data; obtain backup or recovery advice before further testing."
      : physical;
    const approval=external
      ? "On an Apple silicon Mac laptop, unlock the Mac and approve this known accessory if macOS asks. Record any denied-connection or power warning; keep accessory security enabled. Confirm the enclosure/cable supports this Mac and macOS version."
      : a.hardware==="internal"?internal:"Record whether the drive is new or previously worked, the exact macOS version and any recent change. Confirm the drive/enclosure maker's documented model and protocol support before choosing a connection test.";
    const mount=protect
      ? "If a volume is listed, record whether it is mounted, locked or unrecognized. Ask the owner for backup/recovery guidance before mounting or repairing an unreadable volume; do not enter passwords into the case notes."
      : "For an identified, healthy existing volume with protected data, select the volume in Disk Utility and use Mount once if needed. Record any error and stop if it fails. A new blank or unrecognized disk needs a separate owner-approved setup plan; do not initialize or erase it here.";
    const finder="If the intended volume is mounted, check Finder's Settings (Preferences on older macOS) > Sidebar and General for the relevant hard/external disk display options. Record whether the disk was merely hidden, remains unmounted or shows an error.";
    const stop="Stop for unusual HDD clicking, heat, electrical damage or repeated disappearance. If detection or access still fails, save the observations and arrange qualified service or data recovery; do not run destructive resets or erase the disk.";
    const verify="After a safe correction, confirm the same disk and expected capacity remain visible in Disk Utility. If safe, open an existing non-sensitive file and repeat the original task; for a new blank disk, record that no existing-file check applies and keep any unfinished setup open.";
    let title,reason,lead,second,third,fourth,theoryTest;
    if(a.location==="disk_utility"){
      title="Mac volume visibility or mount state needs checking";
      reason="The disk was reported in Disk Utility but not Finder. That supports checking the existing volume's mount/visibility state before assuming the drive has failed.";
      lead="The disk appears in Disk Utility: confirm its exact model and whether the intended existing volume is mounted, locked or unrecognized. "+dataRule;
      second=finder;third=mount;fourth=a.hardware==="internal"?internal:external?"For this external "+connection+" drive, keep the current working connection while checking the volume. "+approval:identifyConnection;
      theoryTest="Compare the intended volume's mount status in Disk Utility with Finder visibility without changing the cable. "+(protect?"Record the result and protect the data before a mount or repair attempt.":"If the known existing volume is healthy, one Mount or Finder visibility correction can distinguish a presentation issue from a connection fault.");
    }else if(a.location==="system_information"){
      title="Mac device detection without a visible storage volume";
      reason="System Information lists a device, but Disk Utility has not shown the expected disk/volume. Detection of a controller or enclosure alone does not establish usable storage.";
      lead="Record the exact System Information entry, then inspect Disk Utility with Show All Devices. Distinguish a detected enclosure/controller from an actual disk and volume. "+dataRule;
      second=approval;third=preserve;fourth="Check the drive/enclosure maker's supported Mac model, connection protocol and macOS compatibility. Keep exact error text and the last working configuration; do not install an unrelated driver or change disk format as a guess.";
      theoryTest="Compare the System Information device entry with the physical-disk and volume entries in Disk Utility; record where detection stops. "+(protect?"Use existing observations before recovery advice; do not repeat failed connection tests.":"If external, compare only one documented compatible cable or direct port and record whether the disk appears.");
    }else if(a.location==="sometimes"){
      title=protect?"Intermittent Mac storage: protect data before further tests":"Intermittent "+connection+" Mac storage connection";
      reason="The drive appears and disappears. This may involve its connection, enclosure, power or storage, but the observations do not identify a failed component.";
      lead=(protect?"Stop repeated connection and repair attempts; preserve the last detection/error and obtain recovery advice before more tests. ":"Record when the drive disappears and whether it vanishes from Disk Utility, System Information or only Finder. ")+dataRule;
      second=protect?"Using information already available, record the exact Mac and drive/enclosure models, connection type, last successful read and backup location. Do not stress the drive with repeated scans.":systemView;
      third=preserve;fourth=approval;
      theoryTest=protect?"Use the recorded disconnect pattern and last successful read to plan data recovery before any further comparison.":a.hardware==="internal"?"Compare the recorded disk visibility and startup/error history with the exact Mac model's service guidance; do not open or reseat integrated storage.":external?"Compare one safe "+connection+" connection condition at a time and observe the same original task; an intermittent success alone does not prove a repair.":"Identify the drive and its connection type, then choose a documented compatible comparison; do not swap a cable or open equipment while the connection type is unknown.";
    }else if(a.location==="missing"){
      title=a.hardware==="internal"?"Internal Mac storage detection needs service":external?"External "+connection+" drive detection needs isolation":"Mac storage connection needs identification";
      reason="Neither Disk Utility nor System Information reportedly shows the expected storage. Confirm the correct device views and the connection type before attributing the fault to the drive.";
      lead=(a.hardware==="internal"?"Internal storage is absent: record the Mac model and Disk Utility observation, then use model-specific recovery/service guidance. ":external?"The external "+connection+" drive is absent: check its accessible power, compatible cable/port and any macOS accessory prompt without opening equipment. ":identifyConnection+" ")+dataRule;
      second=diskView;third=preserve;fourth=approval;
      theoryTest=a.hardware==="internal"?"Confirm whether the intended internal disk is visible in Disk Utility, using the model's Recovery instructions if macOS cannot start. Keep it open for service when absent; do not reseat integrated storage.":protect?"Use existing device-view and external-power observations to obtain data-safe recovery advice before further comparisons.":"After confirming the connection type, compare one compatible cable or direct port at a time and record Disk Utility and System Information detection.";
    }else{
      title="Mac storage visibility needs checking";
      reason="The Mac's storage views have not been checked. First distinguish a hidden/unmounted volume from a device that is not detected.";
      lead=diskView+" "+dataRule;second=systemView;third=a.hardware==="internal"?internal:external?approval:identifyConnection;fourth="Record whether the disk appears in Disk Utility, only in System Information, intermittently, or nowhere. Use the observed result to choose the next comparison; do not infer a failed drive from its absence in Finder.";
      theoryTest="Inspect Disk Utility with Show All Devices and the matching System Information hardware entry, without changing the disk. Record the actual visibility and connection type before choosing a repair.";
    }
    return {title,reason:reason+" "+dataRule,
      alternatives:a.location==="disk_utility"?["Finder display setting or an unmounted/locked existing volume","Volume/filesystem compatibility or an unresolved storage error"]:[external?connection+" cable, port, power, accessory approval or enclosure issue":a.hardware==="internal"?"Internal storage or model-specific hardware/service issue":"Connection type or device visibility has not been established","Storage media, volume or compatible-controller issue requiring further evidence"],
      steps:[lead,second,third,fourth,stop,verify],
      verification:["Confirm the intended disk, model and capacity remain visible in Disk Utility; record the connection and volume state.","If safe, repeat the original access task with an existing non-sensitive file. If no volume/file test applies or the original task still fails, document the remaining work and keep the case open."],
      theoryTest,prevention:external?"Keep a verified backup, record the compatible "+connection+" cable/enclosure and power source, and eject mounted external volumes before unplugging.":"Maintain a verified backup and record the exact Mac model and supported storage/service configuration; follow its documented service path."};
  }

  function driveGuide(session) {
    const a = session.answers;
    const protect = a.data !== "no";
    const dataRule = a.data === "yes"
      ? "Important unbacked-up files were reported. Avoid writes, initialization, formatting, repartitioning and repeated failed tests; stop for recovery advice if the data cannot be accessed safely."
      : a.data === "unknown"
        ? "The contents and backup status are unknown. Treat the drive as containing important files: do not initialize, format or write until the owner confirms the data is protected."
        : "No important files were reported, but confirm the exact disk identity and backup/ownership status before approving any change; a missing drive does not itself justify formatting.";
    const interfaces = {
      sata: {
        label: "SATA", theory: "SATA connection, power or drive detection fault",
        inspect: "For this internal SATA drive, shut down, unplug and follow the manufacturer's battery/ESD procedure. Only on a user-serviceable machine, inspect and reseat both the SATA data cable and SATA power connection; never open the PSU.",
        compare: "If the data is protected and the maker permits it, compare one known-good SATA data cable or supported SATA port at a time with power isolated before changes. Record whether firmware detects the drive afterward.",
        controller: "Check the SATA/storage-controller entry in Device Manager and record its error code and supported driver version. Do not change BIOS storage mode blindly.",
        prevention: "Keep SATA cables seated without strain and record the supported port/controller configuration; maintain a verified backup."
      },
      nvme: {
        label: "NVMe/M.2", theory: "NVMe slot, compatibility or drive detection fault",
        inspect: "For this internal NVMe/M.2 drive, confirm the model's slot supports that drive's protocol and size. Before any reseating, shut down, unplug and follow the maker's battery/ESD procedure; only a user-serviceable device should be opened.",
        compare: "If the data is protected and the maker permits it, reseat the M.2 module in the documented compatible slot with power isolated. Do not force the connector, use an unsupported slot or look for a SATA power cable on an NVMe module.",
        controller: "Check the NVMe/storage-controller entry in Device Manager and the computer maker's supported NVMe driver/firmware guidance. Record error codes; do not switch controller mode or flash firmware as a guess.",
        prevention: "Record the compatible M.2 slot/protocol and supported drive model; maintain a verified backup before future storage changes."
      },
      usb: {
        label: "USB", theory: "USB cable, power or enclosure detection issue",
        inspect: "For this external USB drive, inspect the USB connector and the enclosure's approved power adapter without opening the enclosure or computer. Safely disconnect it before changing its cable; do not force connectors.",
        compare: "If a safe comparison is available, test a known-good USB data cable and a direct USB port instead of a hub, changing one item at a time. Use only the enclosure's specified power adapter and record Device Manager detection.",
        controller: "Check Device Manager for the USB mass-storage device or USB-controller error and record whether Windows notices a connection. Confirm any enclosure power requirement using its manufacturer's instructions.",
        prevention: "Use the enclosure's approved power supply and a reliable data cable; safely eject it before disconnecting and maintain a verified backup."
      }
    };
    const device = interfaces[a.hardware];
    let title, first, steps, theoryTest;
    if (a.location === "windows") {
      title = "Windows storage visibility or controller issue";
      first = "The drive is visible in BIOS/UEFI but missing in Windows. Inspect Disk Management and Device Manager read-only, and record the exact model, capacity, disk status and any error code. " + dataRule;
      steps = [first, device.controller,
        "Distinguish an existing offline disk or missing drive letter from an unknown/unallocated/encrypted disk. Record the status; ask the owner/technician to confirm the correct existing volume before any reversible visibility change. Do not initialize or format uncertain contents.",
        protect ? "If existing files cannot be read safely, stop write-heavy repairs and obtain backup or recovery advice before driver/firmware changes. Preserve the observed status for the technician." : "If Device Manager identifies a controller error, use the exact computer/enclosure maker's supported driver procedure after confirming the affected device; record the change and avoid unrelated firmware or partition changes.",
        "If the drive starts disappearing from device detection as well, treat that as new evidence. " + device.inspect,
        "Recheck the same drive's detection and capacity. If safe, read an existing file; if it is new/empty, record that no existing-file test applies. Keep the case open if detection or the original task still fails."
      ];
      theoryTest = "With the drive visible in firmware, record Disk Management and Device Manager status for this " + device.label + " device before touching hardware. An OS visibility/controller finding narrows the next action without proving drive failure.";
    } else {
      title = a.location === "sometimes" ? "Intermittent " + device.label + " connection or drive fault" : device.theory;
      first = a.location === "sometimes"
        ? "Record when this " + device.label + " drive disappears and whether the loss occurs in firmware, Device Manager or only File Explorer. Avoid repeated disconnect/restart attempts when data may be at risk. " + dataRule
        : a.hardware === "usb"
          ? "Check the external USB drive in the firmware's USB device view, if available, and Windows Device Manager; absence from a boot-device list alone does not prove failure. Record its model/status. " + dataRule
          : "The " + device.label + " drive is missing from BIOS/UEFI. Record the correct firmware storage page, supported drive/slot and model before trying Windows drive-letter repairs. " + dataRule;
      steps = [first, protect && a.location === "sometimes" ? "Record the drive model, interface and known backup location using existing information. Avoid new scans, reseating or reconnecting the unstable drive before recovery advice." : device.inspect,
        protect && a.location === "sometimes" ? "With unprotected or uncertain data and intermittent detection, stop substitution tests and seek recovery advice before stressing the drive further. Record the last successful read and disconnect pattern." : device.compare,
        "If the drive becomes reliably detectable, inspect its capacity/status read-only in Windows. " + device.controller,
        "Stop if a mechanical HDD clicks unusually, the drive/enclosure overheats, or detection keeps failing. Seek qualified service or data recovery; do not run destructive repair commands or repeated trial writes.",
        "Verify the correct drive stays detected and, if safe, read an existing non-sensitive file. Record any replacement/cable/port change; keep the case open if the original task cannot be verified."
      ];
      theoryTest = protect && a.location === "sometimes" ? "Record where detection disappears and obtain data-recovery advice before additional tests; protecting the unbacked-up/unknown files takes priority." : device.compare;
    }
    return {title, reason: "The reported detection level is " + (a.location === "windows" ? "visible in BIOS/UEFI but absent in Windows" : a.location === "bios" ? "not detected in BIOS/UEFI" : "intermittent") + " on a " + device.label + " device. " + dataRule,
      alternatives: a.location === "windows" ? ["Windows disk visibility, volume state or supported controller/driver issue", "An intermittent " + device.label + " connection or actual drive fault"] : [device.label + " connection, power or supported-interface detection problem", "Failing drive or enclosure/controller hardware"],
      steps, verification: ["Confirm the intended drive remains detectable with the correct model and capacity.", "If safe, read an existing non-sensitive file; for a confirmed new empty drive, record the applicable detection/task check instead."],
      theoryTest, prevention: device.prevention};
  }

  function powerGuide(session) {
    const a = session.answers;
    const desktop = a.source === "desktop", laptop = a.source === "laptop";
    const sourceCheck = desktop
      ? "Use a known-working outlet and check the desktop's external PSU switch and power-cord seating. Inspect only accessible external connections; never open the PSU."
      : laptop
        ? "Check the laptop's exact model, approved charger rating/connector and charging indicator using the maker's instructions. Use a known-compatible charger and working outlet; do not try arbitrary adapters or open a sealed battery compartment."
        : "Identify the exact computer model and whether it uses a laptop charger or a desktop power supply before choosing a test source. Use only a manufacturer-compatible source and a known-working outlet.";
    const sourceRecord = desktop
      ? "Record the desktop model, external PSU-switch position and condition of the external power lead. Do not open the PSU or repeat an already failed source comparison."
      : laptop
        ? "Record the laptop model, approved charger rating/connector and charging-indicator behavior. Do not substitute a different charger specification or open a sealed battery compartment."
        : "Record the computer model and identify its manufacturer-approved power source; do not select an adapter by connector shape alone.";
    const screenCheck = laptop
      ? "Check the laptop's built-in screen brightness and any manufacturer-supported external display. Record its model-specific POST indicators; do not reset firmware blindly."
      : desktop
        ? "Confirm the desktop monitor's documented input and the correct graphics output. Record motherboard POST indicators; do not reset firmware blindly."
        : "Identify whether the intended display is built-in or external, then check its documented brightness/input and record model-specific POST indicators.";
    const tested = a.comparison === "yes"
      ? "The working outlet and compatible source were already tested without success. Record which source was used and its indicator behavior; do not repeat the same test or buy a replacement without further evidence."
      : a.comparison === "partial"
        ? "Only part of the power comparison was completed. Record whether the outlet or compatible source was tested, then test only the missing part if an approved source is available."
        : "No known-good external power comparison has been completed. " + sourceCheck;
    let title, lead;
    if (a.response === "running") {
      title = "Display or POST issue with power present";
      lead = "Fans/lights stay on, so total loss of power is not established. Check the monitor's power/input and record whether a startup image or model-specific POST indicator appears before blaming the PSU.";
    } else if (a.response === "brief") {
      title = "Power protection or early startup fault";
      lead = "Lights/fans start and immediately stop. Avoid repeated power cycling; record the duration and diagnostic pattern, inspect the approved external power source and stop for heat, burning smells or battery damage.";
    } else if (a.comparison === "yes") {
      title = laptop ? "Laptop charging or internal power fault" : desktop ? "Desktop internal power or startup fault" : "Power source or internal startup fault";
      lead = "The known-working outlet and compatible power source did not restore power. " + (laptop ? "Record the laptop's charging indicator and the approved charger's indicator, then consult the exact model's power diagnostics." : desktop ? "Record the desktop's external PSU switch, power-cord seating and any motherboard diagnostic indicator without opening the PSU." : "Record the exact computer and tested power-source models before arranging qualified diagnostics.");
    } else {
      title = "External power delivery needs checking";
      lead = a.comparison === "partial" ? "Complete the missing external power comparison first. " + tested + " " + sourceCheck : sourceCheck;
    }
    const steps = [lead + " " + electricalStop,
      a.response === "running" ? screenCheck : tested,
      a.response === "running" ? (a.comparison === "yes" ? sourceRecord : sourceCheck) + " Record the already completed comparison: " + (a.comparison === "yes" ? "working outlet and compatible source tested" : a.comparison === "partial" ? "only one comparison completed" : "no comparison completed") + "." : sourceRecord,
      "Disconnect power before removing unnecessary external USB/peripheral devices. Reconnect the approved source and attempt one normal startup; record whether there is no response, a brief response, or sustained lights/fans.",
      a.response === "running" ? "If power stays on but no image/POST completion appears, continue with a display/POST investigation using the recorded code and model. Arrange qualified service when the official guide calls for internal diagnostics." : "If safe external checks do not restore power, stop and arrange qualified service; do not open a PSU, probe live components or keep cycling power. Save the tested outlet/source and indicator results.",
      "Verify a normal startup with the expected display, then a normal shutdown and another start. If the original failure remains or no safe test source was available, keep the case open and record that reason."
    ];
    return {title, reason: (desktop ? "A desktop with an external PSU connection" : laptop ? "A laptop using a charger" : "A computer with an unconfirmed source type") + " was reported. " + (a.response === "running" ? "Sustained lights/fans point the next check toward display/POST." : a.response === "brief" ? "A brief response can indicate protection or an early hardware fault, not necessarily an empty battery." : "No power indicators were reported.") + " " + tested,
      alternatives: a.response === "running" ? ["Display path or model-specific POST failure", "Unstable power delivery or another early startup fault"] : [a.comparison === "yes" ? "Internal power, charging or motherboard fault needing diagnostics" : "Outlet, external cord, approved charger or supply-switch problem", "Model-specific protection or early hardware startup fault"],
      steps, verification: ["Confirm normal power-on with the expected startup display.", "Perform a normal shutdown and another start without repeating the failure."],
      theoryTest: a.response === "running" ? "Observe a startup image and the model-specific POST indicator while power remains on; a persistent no-image fault should follow the display/POST path." : a.comparison === "yes" ? "Document the failed known-compatible source/outlet comparison and the model's diagnostic indicators; escalate for internal testing without opening the PSU." : tested + " " + sourceCheck,
      prevention: laptop ? "Record the approved charger specification, avoid cable strain and follow the maker's battery/charging guidance." : desktop ? "Record the tested external power lead/outlet and keep the PSU switch accessible; have damaged leads replaced by the equipment owner." : "Record the exact model and approved power-source specification for future support."
    };
  }

  const cases = [
    {id:"ram-hardware",name:"Memory / RAM not detected",questions:[
      question("boot","What happens when the computer starts?",[["no_post","Lights or fans run but no startup screen"],["boots","Windows starts, but RAM is missing"],["beeps","There are beeps or diagnostic lights"],["no_power","No power, lights or fans"]]),
      question("change","Did the issue begin after installing or moving RAM?",[["yes","Yes, RAM was changed"],["no","No hardware change"],["unknown","Not sure"]]),
      question("test","Does it work with the original memory or one known-compatible module?",[["yes","Yes"],["no","No"],["untested","Not tested yet"]])],guide:ramGuide},
    {id:"no-signal-hardware",name:"Monitor shows no signal",questions:[
      question("screen","Does the monitor show its own menu or power indicator?",[["yes","Yes, the monitor menu works"],["no","No power or menu"],["unknown","Not checked"]]),
      question("computer","Does the computer itself power on?",[["yes","Yes, fans/lights start"],["no","No power"],["unsure","Not sure"]]),
      question("comparison","Which single display change restored the picture, if any?",[["cable","A different cable restored the picture"],["input","Selecting the correct input restored it"],["monitor","A different monitor works"],["no","No tested combination worked"],["untested","Not tested yet"]])],guide:displayGuide},
    {id:"drive-hardware",name:"HDD / SSD not detected",questions:[
      question("location","Where is the drive missing?",[["bios","Not listed in BIOS/UEFI"],["windows","In BIOS but not in Windows"],["sometimes","It disappears intermittently"]]),
      question("data","Does the drive contain important files that are not backed up?",[["yes","Yes, important files"],["no","No important files"],["unknown","Not sure"]]),
      question("hardware","Is this an internal SATA/NVMe drive or an external USB drive?",[["sata","Internal SATA"],["nvme","Internal NVMe/M.2"],["usb","External USB"]])],guide:driveGuide},
    {id:"power-hardware",name:"Computer power / no startup",questions:[
      question("response","What happens when you press the power button?",[["none","No lights, fans, or sound"],["brief","Lights or fans start then stop"],["running","Fans/lights stay on, but no picture"]]),
      question("source","What kind of computer and power supply is it?",[["desktop","Desktop plugged into wall"],["laptop","Laptop with charger"],["unknown","Not sure"]]),
      question("comparison","Have you tested a known-working outlet and compatible power source?",[["yes","Yes, still fails"],["no","Not yet"],["partial","Only one of those"]])],guide:powerGuide}
  ];
  const macDriveQuestions=[
    question("location","Where does macOS show the drive?",[["disk_utility","In Disk Utility, but not in Finder"],["system_information","Only in System Information"],["missing","In neither place after checking"],["sometimes","It appears and disappears"],["unknown","I have not checked yet"]]),
    question("data","Does the drive contain important files that are not backed up?",[["yes","Yes, important files"],["no","No important files"],["unknown","Not sure"]]),
    question("hardware","How is this drive connected to the Mac?",[["usb","External USB (including USB-C)"],["thunderbolt","External Thunderbolt"],["internal","Internal storage"],["unknown","Not sure"]])
  ];
  function explicitMacStorage(text){
    // The affected device comes from the reported problem, not the computer
    // running Case Closed. An explicit Windows/Boot Camp report keeps its PC guide.
    if(/\bboot\s*camp\b|\b(?:running|using|booted into|in)\s+(?:microsoft\s+)?windows\b/i.test(text))return false;
    return /\b(?:macos|mac\s+os(?:\s+x)?|mac\s*book|imac|mac\s+(?:mini|studio|pro)|macintosh)\b|(?:^|\b(?:my|our|this|the|a|on))\s*mac\b(?![-\s]*(?:address|compatible|formatted)\b)/i.test(text);
  }
  const oldCreate=base.createSession.bind(base),oldDetect=base.detect.bind(base),oldAnswer=base.answer.bind(base),oldNext=base.nextQuestion.bind(base),oldExplain=base.explain.bind(base);
  const failure=/\b(?:not|no|won'?t|doesn'?t|isn'?t|can'?t|cannot|unable|fail(?:s|ed|ing|ure)?|missing|disappear(?:s|ed|ing)?|undetected|unrecognized|unrecognised|beeps?|beeping|stopped|dead|blank|black|clicks?|clicking|error)\b/i;
  function match(text) {
    const symptom=normalize(text);
    const ram=/\b(?:ram|dimm|memory\s+(?:stick|module))\b/i.test(symptom) || /\b(?:new|added|installed|upgraded?)\s+(?:my\s+|the\s+)?memory\b/i.test(symptom);
    if(ram && (failure.test(symptom)||/\b(?:added|installed|replaced|upgrad(?:e|ed|ing)|reseat(?:ed)?|new)\b/i.test(symptom))) return cases[0];
    const drive=/\b(?:ssd|hdd|hard\s*drive|hard\s*disk|solid[ -]?state\s+drive|nvme|m\.?2|disk\s+drive|storage\s+drive|internal\s+drive|external\s+drive)\b/i;
    if((drive.test(symptom)&&failure.test(symptom)) || /\b(?:no boot device|boot device not found|(?:drive|disk) not detected|not detecting (?:my |the )?(?:internal |external )?(?:drive|disk))\b/i.test(symptom)) return cases[2];
    if(/\b(?:no (?:input )?signal|no video output)\b/i.test(symptom) || (/\b(?:monitor|display|screen|hdmi|displayport)\b/i.test(symptom)&&/\b(?:blank|black|no (?:picture|image)|not (?:working|detected)|won'?t (?:work|turn on)|does(?:n'?t| not) (?:work|turn on)|stopped working)\b/i.test(symptom))) return cases[1];
    const computer=/\b(?:pc|computer|desktop|laptop|notebook|system|machine)\b/i;
    const power=/\b(?:(?:will not|does not|won'?t|doesn'?t|can'?t|cannot)\s+(?:(?:turn|power)\s+on|start)|(?:no|zero|without)\s+(?:power|lights?|fans?|response)|dead|(?:is not|isn'?t|not)\s+(?:powering|turning)\s+on|stopped\s+(?:turning on|powering on|starting)|power button\s+(?:does nothing|not working)|nothing happens (?:when|after) (?:i )?(?:press|pressing) (?:the )?power)\b/i;
    if(computer.test(symptom)&&power.test(symptom)) return cases[3];
    return null;
  }
  function detect(text) {
    const normalized=normalize(text),found=match(normalized);
    if(!found)return oldDetect(normalized);
    const macDrive=found.id==="drive-hardware"&&explicitMacStorage(normalized);
    return {id:found.id,name:macDrive?"Mac storage / drive not detected":found.name,confidence:"moderate",method:"Hardware symptom match",...(macDrive?{targetOS:"macos"}:{})};
  }
  function createSession(text,evidence) {
    const session=oldCreate(text,evidence);
    session.profile=detect(session.symptom);
    session.caseClosedQuestions=[];
    session.answerLog=[];
    return session;
  }
  function nextQuestion(session) {
    const hardware=cases.find(item=>item.id===session?.profile?.id);
    if(hardware){
      const questions=hardware.id==="drive-hardware"&&session.profile.targetOS==="macos"?macDriveQuestions:hardware.questions;
      return questions.find(item=>!(item.id in (session.answers||{})))||null;
    }
    const next=oldNext(session); if(next) return next;
    if(Object.keys(session.answers||{}).length>=3) return null;
    return [
      question("detail_3","What did you observe when the problem last happened?",[["error","An error code or warning"],["no_error","No error message"],["unsure","I cannot tell"]]),
      question("scope_3","Does the problem happen every time?",[["always","Every time"],["sometimes","Sometimes"],["unknown","Not sure"]]),
      question("change_3","Was there a recent hardware or software change?",[["yes","Yes"],["no","No"],["unsure","Not sure"]])
    ].find(item=>!(item.id in (session.answers||{})))||null;
  }
  function answer(session,id,value) {
    const next=nextQuestion(session);
    if(!next||next.id!==id) throw Error("This question is no longer active.");
    const choice=next.choices.find(item=>item.value===value);
    if(!choice) throw Error("Choose one of the offered answers.");
    if(cases.some(item=>item.id===session.profile.id)||id.endsWith("_3")) session.answers[id]=value;
    else oldAnswer(session,id,value);
    if(!Array.isArray(session.answerLog)) session.answerLog=[];
    session.answerLog.push({id,question:next.text,answer:choice.label,value});
    return nextQuestion(session);
  }
  function explain(session) {
    if(nextQuestion(session)) return {summary:"Answer the three diagnostic questions before seeing possible causes.",hypothesis:{title:"Collecting evidence",reason:"The case needs three observations before comparing possible causes."},steps:[],verification:[],verified:[],supported:false,pendingQuestions:true};
    const hardware=cases.find(item=>item.id===session?.profile?.id);
    if(hardware) {
      const guide=hardware.id==="drive-hardware"&&session.profile.targetOS==="macos"?macDriveGuide(session):hardware.guide(session);
      return {summary:"These are possible causes, not confirmed hardware findings.",hypothesis:{title:guide.title,reason:guide.reason},alternatives:guide.alternatives,steps:guide.steps,verification:guide.verification,theoryTest:guide.theoryTest,prevention:guide.prevention,verified:(session.evidence||[]).filter(item=>item.status==="attention"),supported:true,certainty:"Unconfirmed",source:"Hardware safety-first rules"};
    }
    const report=oldExplain(session);
    const fallback=["Record the exact symptom and any error code before changing settings.","Confirm the affected device, application or connection and check for visible damage.","Test a second known-working cable, port, network or device when applicable.","Review the relevant built-in Windows status or manufacturer's diagnostics without deleting data.","Apply one safe, reversible fix from the device maker or Windows support, then restart only if required.","Repeat the original problem and record whether it is resolved; seek qualified support if it persists."];
    return {...report,alternatives:report.alternatives?.length?report.alternatives:["A configuration, software or driver issue","A hardware, connection or external-service issue"],steps:[...(report.steps||[]),...fallback].slice(0,6),theoryTest:report.theoryTest||"Repeat the original symptom, then change one relevant condition at a time and record the result before accepting a likely cause.",prevention:report.prevention||"Record the working configuration and any supported update or maintenance step that reduces recurrence."};
  }
  return {...base,starters:[...base.starters,
    {id:"ram-hardware",title:"RAM not detected",text:"My PC beeps after I added new RAM."},
    {id:"drive-hardware",title:"SSD missing",text:"My computer does not detect my new SSD."},
    {id:"mac-drive-hardware",title:"Mac drive missing",text:"My Mac does not detect my new SSD."},
    {id:"no-signal-hardware",title:"Monitor says no signal",text:"My external monitor says no signal when my PC powers on."},
    {id:"power-hardware",title:"PC will not turn on",text:"My PC has no power."},
    {id:"hdd-hardware",title:"HDD missing",text:"My hard drive is missing after reboot."}
  ],detect,createSession,nextQuestion,answer,explain,supportedTypes:[...(base.supportedTypes||[]),...cases.map(item=>item.name)]};
});
