(function(root,factory){
  "use strict";
  if(typeof module==="object"&&module.exports)module.exports=factory;
  if(root&&root.CaseClosedOffline)root.CaseClosedOffline=factory(root.CaseClosedOffline);
})(typeof globalThis!=="undefined"?globalThis:null,function(base){
  "use strict";
  const q=(id,text,choices)=>({id,text,why:"This answer helps distinguish competing causes before suggesting a repair.",choices:choices.map(([value,label])=>({value,label}))});
  const cases=[
    {id:"ram-hardware",name:"Memory / RAM not detected",match:/\b(ram|memory|dimm|memory stick)\b[\s\S]{0,95}\b(not detected|not detecting|not recognized|missing|failed|failure|error|won.t boot|doesn.t boot|upgrade|new|installed|reseat|beep|black screen)\b|\b(not detected|not detecting|not recognized|missing|bad|faulty)\b[\s\S]{0,50}\b(ram|memory|dimm)\b/i,
     questions:[
       q("boot","What happens when the computer starts?",[["no_post","Lights or fans run but no startup screen"],["boots","Windows starts, but RAM is missing"],["beeps","There are beeps or diagnostic lights"]]),
       q("change","Did the issue begin after installing or moving RAM?",[["yes","Yes, RAM was changed"],["no","No hardware change"],["unknown","Not sure"]]),
       q("test","Does it work with the original memory or one known-compatible module?",[["yes","Yes"],["no","No"],["untested","Not tested yet"]])],
     guide:s=>({title:"Memory compatibility or seating issue",reason:"A loose or incompatible RAM module and a faulty slot/module can cause similar symptoms. Answers alone cannot prove which.",alternatives:["RAM module not fully seated or unsupported by the motherboard","Faulty RAM module, memory slot, or motherboard"],
     steps:["If the computer shows smoke, liquid damage, a swollen battery, or burning smells, stop and seek professional service.",
       "Shut down the computer, switch off the power supply if present, unplug it from the wall, and disconnect peripherals. On laptops with internal batteries, follow the manufacturer's service instructions; do not open a sealed or warranty-restricted device.",
       "Check the manufacturer's documentation for supported RAM type, capacity, slot arrangement, and any diagnostic LED or beep code.",
       "Only if the computer is user-serviceable: follow the manufacturer's electrostatic-discharge precautions, open its memory-access cover, release the clips, and reseat the RAM firmly until both latches engage. Never touch exposed contacts or work while powered.",
       "If supported, test one known-compatible module in the manufacturer-recommended slot, then compare another compatible module or slot one at a time. Stop if unsure or if internal power cannot be isolated.",
       "Reconnect power, boot, check BIOS/UEFI memory amount and Windows Task Manager → Performance → Memory. If RAM still is not detected, obtain professional hardware diagnostics."],
     verification:["Confirm BIOS/UEFI and Windows report the expected installed RAM.","Restart twice and check for repeat memory errors."]})},
    {id:"no-signal-hardware",name:"Monitor shows no signal",match:/\b(no signal|no input signal|monitor (?:is |shows? )?(?:blank|black|not (?:working|detected))|displayport no signal|hdmi no signal|no video output)\b/i,
     questions:[q("screen","Does the monitor show its own menu or power indicator?",[["yes","Yes, the monitor menu works"],["no","No power or menu"],["unknown","Not checked"]]),
       q("computer","Does the computer itself power on?",[["yes","Yes, fans/lights start"],["no","No power"],["unsure","Not sure"]]),
       q("comparison","Does another known-good cable, input, or monitor work?",[["yes","Yes, one combination works"],["no","No combination works"],["untested","Not tested"]])],
     guide:s=>({title:"Display signal path or computer startup issue",reason:"A bad video cable or incorrect input can mimic a graphics output or startup fault. Monitor and computer evidence must be separated.",alternatives:["Incorrect input selection, loose or faulty HDMI/DisplayPort cable","Graphics output, monitor, or computer power-on/self-test failure"],
     steps:["Check the monitor's own power light and menu; stop using equipment with damaged electrical cables or a burning smell.",
       "Verify the monitor is connected to a working outlet and the correct HDMI/DisplayPort input is selected in its on-screen menu.",
       "Turn off the computer and monitor, unplug both before changing physical video connections, and reseat the video cable at each end.",
       "Reconnect and test a known-good cable and another display input. If using a dedicated GPU, check the documented correct graphics output rather than guessing.",
       "Test the monitor with another known-working device, or the computer with a known-working monitor. Record which combination displays an image.",
       "If there is still no picture before Windows loads, record motherboard diagnostic lights or beep codes and consult manufacturer hardware support; do not reset firmware blindly."],
     verification:["Confirm the expected image appears on the original monitor and input.","Restart and verify the signal persists."]})},
    {id:"drive-hardware",name:"HDD / SSD not detected",match:/\b(ssd|hdd|hard drive|hard disk|nvme|m\.2|internal drive|disk drive|storage drive)\b[\s\S]{0,95}\b(not detected|not detecting|not recognized|missing|disappeared|not showing|not found|won.t show|unallocated|failed|failure)\b|\b(no boot device|boot device not found|drive not detected|disk not detected|not detecting(?: my| the)? (?:internal |external )?(?:ssd|hdd|hard drive|disk|drive))\b/i,
     questions:[q("location","Where is the drive missing?",[["bios","Not listed in BIOS/UEFI"],["windows","In BIOS but not in Windows"],["sometimes","It disappears intermittently"]]),
       q("data","Does the drive contain important files that are not backed up?",[["yes","Yes, important files"],["no","No important files"],["unknown","Not sure"]]),
       q("hardware","Is this an internal SATA/NVMe drive or an external USB drive?",[["sata","Internal SATA"],["nvme","Internal NVMe/M.2"],["usb","External USB"]])],
     guide:s=>({title:"Drive detection, connection or storage-controller issue",reason:"A missing drive may be a physical connection or power problem, a configuration/driver issue, or an actual drive failure. No software scan alone can distinguish these.",alternatives:["Drive cable, USB enclosure, power or controller/driver detection issue","Failing HDD/SSD or unsupported device / slot"],
     steps:["If the drive has important unbacked-up data, stop repeated boot attempts and avoid writes; do not initialize, format, repartition, or run destructive repair commands.",
       "Check whether the drive appears in BIOS/UEFI or in Windows Disk Management, and record its exact label/status without making changes.",
       "For an external drive, safely unplug it and test a known-good cable, USB port and suitable power adapter without forcing connectors.",
       "For an internal drive, shut down, power off and unplug before touching hardware. Only on user-serviceable machines, follow manufacturer ESD instructions and inspect/reseat the supported SATA data/power connection or M.2 module.",
       "If detected in BIOS but absent in Windows, inspect Device Manager and Disk Management for controller issues; use only manufacturer-supported drivers. Do not click Initialize or Format on a drive with uncertain contents.",
       "If still absent, or the drive clicks, overheats or repeatedly disappears, stop tests and seek professional service or data recovery before replacing it."],
     verification:["Confirm the original drive is detected reliably with the correct capacity.","If safe, open an existing non-sensitive file without formatting or writing to the drive."]})},
    {id:"power-hardware",name:"Computer power / no startup",match:/\b(no power|won.t (?:turn|power) on|doesn.t (?:turn|power) on|computer (?:will not|won.t) start|pc (?:will not|won.t) start|power button (?:does nothing|not working)|pc dead)\b/i,
     questions:[q("response","What happens when you press the power button?",[["none","No lights, fans, or sound"],["brief","Lights or fans start then stop"],["running","Fans/lights stay on, but no picture"]]),
       q("source","What kind of computer and power supply is it?",[["desktop","Desktop plugged into wall"],["laptop","Laptop with charger"],["unknown","Not sure"]]),
       q("comparison","Have you tested a known-working outlet and compatible power source?",[["yes","Yes, still fails"],["no","Not yet"],["partial","Only one of those"]])],
     guide:s=>({title:"Power delivery or early hardware startup issue",reason:"A bad outlet, adapter or cable may produce the same symptom as a failed power supply, motherboard, or display.",alternatives:["Outlet, power cord, charger or external power-delivery fault","Internal power supply, motherboard or early boot/POST failure"],
     steps:["If you notice sparks, smoke, burning smell, a swollen battery or exposed wiring, stop immediately, unplug only if safe and seek qualified service.",
       "Confirm the wall outlet works using a safe known-working device, and check the manufacturer's rated power adapter and cable for visible damage.",
       "Disconnect external peripherals, shut down if possible and unplug the computer before inspecting or reconnecting cables.",
       "For laptops, reconnect a known-compatible original-specification charger; for desktops, check external PSU switch and power-cord seating without opening the power supply.",
       "Try one normal startup and record whether fans, LEDs, beep codes or the manufacturer logo appear; distinguish no power from no display.",
       "If the device still fails, consult its exact model's official diagnostic-light guide or qualified service. Never open a PSU or probe live electrical components."],
     verification:["Confirm normal power-on with the expected startup display.","Perform a normal shutdown and another start without repeating the failure."]})}
  ];
  const oldCreate=base.createSession.bind(base),oldDetect=base.detect.bind(base),oldAnswer=base.answer.bind(base),oldNext=base.nextQuestion.bind(base),oldExplain=base.explain.bind(base);
  function match(text){
    const symptom=String(text||"");
    // Everyday IT language: allow the symptom before OR after the device name.
    if(/\b(ram|dimm|memory (?:stick|module))\b/i.test(symptom)&&
      /\b(beeps?|beeping|added|installed|replaced|upgrade|not detected|not detecting|missing|won.t boot|doesn.t boot)\b/i.test(symptom))return cases[0];
    if(/\b(ssd|hdd|hard drive|hard disk|nvme|m\.2|disk drive)\b/i.test(symptom)&&
      /\b(does not detect|doesn.t detect|can.t detect|cannot detect|won.t detect|not detecting|not detected|not showing|not found|missing|disappeared|unrecognized|not recognized|failed)\b/i.test(symptom))return cases[2];
    if(/\b(pc|computer|desktop|laptop|system|machine)\b/i.test(symptom)&&
      /\b(will not turn on|does not turn on|doesn.t turn on|won.t turn on|will not start|won.t start|no power|dead|not powering on)\b/i.test(symptom))return cases[3];
    return cases.find(c=>c.match.test(symptom));
  }
  function detect(text){const found=match(text);return found?{id:found.id,name:found.name,confidence:"moderate",method:"Hardware symptom match"}:oldDetect(text);}
  function createSession(text,evidence){const s=oldCreate(text,evidence);s.profile=detect(s.symptom);s.caseClosedQuestions=[];return s;}
  function nextQuestion(s){
    const hardware=cases.find(c=>c.id===s?.profile?.id);
    if(hardware)return hardware.questions.find(q=>!(q.id in (s.answers||{})))||null;
    const n=oldNext(s);if(n)return n;
    const count=Object.keys(s.answers||{}).length;
    if(count>=3)return null;
    return [
      q("detail_3","What did you observe when the problem last happened?",[["error","An error code or warning"],["no_error","No error message"],["unsure","I cannot tell"]]),
      q("scope_3","Does the problem happen every time?",[["always","Every time"],["sometimes","Sometimes"],["unknown","Not sure"]]),
      q("change_3","Was there a recent hardware or software change?",[["yes","Yes"],["no","No"],["unsure","Not sure"]])
    ].find(x=>!(x.id in (s.answers||{})))||null;
  }
  function answer(s,id,value){
    const hardware=cases.find(c=>c.id===s?.profile?.id);
    const next=nextQuestion(s);
    if(!next||next.id!==id)throw Error("This question is no longer active.");
    if(!next.choices.some(c=>c.value===value))throw Error("Choose one of the offered answers.");
    if(hardware||id.endsWith("_3")){s.answers[id]=value;return nextQuestion(s);}
    return oldAnswer(s,id,value);
  }
  function explain(s){
    if(nextQuestion(s))return {summary:"Answer the three diagnostic questions before seeing possible causes.",hypothesis:{title:"Collecting evidence",reason:"The case needs three observations before comparing possible causes."},steps:[],verification:[],verified:[],supported:false,pendingQuestions:true};
    const hardware=cases.find(c=>c.id===s?.profile?.id);
    if(hardware){
      const g=hardware.guide(s),a=s.answers||{};
      let priority="",comparison=g.alternatives.slice();
      if(hardware.id==="ram-hardware"){
        if(a.test==="yes")priority="The original or single known-compatible module works, so focus on the changed module's compatibility and seating before declaring the motherboard faulty.";
        else if(a.boot==="beeps")priority="Record the model-specific POST beep or diagnostic light pattern. It cannot be interpreted reliably without the manufacturer code chart.";
        else if(a.change==="no")priority="There was no reported recent RAM change, so a loose upgrade is not established; include module and slot failure in the investigation.";
      }else if(hardware.id==="drive-hardware"){
        if(a.location==="windows"){priority="The drive is reported in BIOS/UEFI but absent in Windows. Investigate Windows disk/controller visibility before touching internal hardware.";comparison=["Windows controller/driver, offline disk or partition visibility issue",...comparison];}
        if(a.location==="bios")priority="The drive is absent from BIOS/UEFI, which makes Windows drive-letter repairs unlikely to help. Check supported connection and controller detection first.";
        if(a.data==="yes")priority+=" IMPORTANT: The user reported unbacked-up files. Avoid initialization, formatting and write-heavy tests; recommend data recovery when appropriate.";
      }else if(hardware.id==="no-signal-hardware"){
        if(a.computer==="no"){priority="The computer does not appear to power on. Investigate power delivery first rather than blaming the video cable.";comparison=["Computer power or startup failure",...comparison];}
        else if(a.screen==="no"){priority="The monitor menu/power indicator does not work. Test monitor power and outlet before troubleshooting graphics drivers.";comparison=["Monitor or monitor power failure",...comparison];}
        else if(a.comparison==="yes")priority="A known-good alternative works; compare the original cable, input and monitor before replacing graphics hardware.";
      }else if(hardware.id==="power-hardware"){
        if(a.response==="running"){priority="The computer reports sustained fans or lights but no image. This may be a display/POST issue rather than total loss of power.";comparison=["Display path or POST failure",...comparison];}
        else if(a.comparison==="yes")priority="A known-good outlet and compatible power source were already tested; internal hardware service may be needed.";
        else if(a.comparison==="no")priority="A known-good external power source has not been tested. Start with the non-invasive outlet and adapter checks.";
      }
      const steps=g.steps.slice();
      // Branches change the first action, not only a paragraph about the likely cause.
      if(hardware.id==="no-signal-hardware"){
        if(a.screen==="no"||a.computer==="no"){
          steps[0]="First isolate power: check the computer and monitor power lights, approved adapters, accessible power switches and known-working wall outlets. Do not open a PSU, touch exposed wiring or continue if there is smoke or burning smell.";
          steps[1]="If either device has no power, restore its safe external power connection before investigating HDMI, DisplayPort, drivers or graphics output.";
          priority="One or both devices reportedly have no power. Start with power delivery, not an unproven video-cable fault. "+priority;
          comparison=["Monitor or computer power supply / outlet fault","Possible display signal fault only after both devices power on"];
        }else if(a.comparison==="yes"){
          steps[0]="A different known-good cable, input or monitor worked. Start by identifying exactly which substitution restored the image; compare the original cable and selected monitor input before changing graphics drivers.";
          steps[1]="With both devices safely powered off and unplugged before reconnecting hardware, inspect the original video cable and ports for damage. Replace a confirmed bad cable; do not force connectors.";
          priority="A working alternative narrows the investigation toward the original signal cable, input or monitor. "+priority;
          comparison=["Original cable, selected display input or connector issue","Graphics output or monitor failure if substitutions do not isolate it"];
        }
      }else if(hardware.id==="drive-hardware"&&a.location==="windows"){
        steps[1]="The drive appears in BIOS/UEFI: inspect Windows Disk Management and Device Manager read-only first. Record whether it is offline, lacks a drive letter or has a controller error; do not initialize, format or repartition.";
      }else if(hardware.id==="ram-hardware"&&a.test==="yes"){
        steps[2]="The original/known-compatible RAM works. Compare the new RAM module's specifications with the motherboard's official supported-memory list before reseating or replacing anything.";
      }else if(hardware.id==="power-hardware"&&a.response==="running"){
        steps[1]="Because lights or fans remain on, check the external monitor's power/input and any POST indicator codes before concluding that the computer has no power.";
      }
      return {summary:"These are possible causes, not confirmed hardware findings.",hypothesis:{title:g.title,reason:[priority,g.reason].filter(Boolean).join(" ")},alternatives:comparison.slice(0,4),steps,verification:g.verification,verified:(s.evidence||[]).filter(e=>e.status==="attention"),supported:true,certainty:"Unconfirmed",source:"Hardware safety-first rules"};
    }
    const report=oldExplain(s);const fallback=[
      "Record the exact symptom and any error code before changing settings.",
      "Confirm the affected device, application or connection and check for visible damage.",
      "Test a second known-working cable, port, network or device when applicable.",
      "Review the relevant built-in Windows status or manufacturer's diagnostics without deleting data.",
      "Apply one safe, reversible fix from the device maker or Windows support, then restart only if required.",
      "Repeat the original problem and record whether it is resolved; seek qualified support if it persists."
    ];
    return {...report,alternatives:["A configuration, software or driver issue","A hardware, connection or external-service issue"],steps:[...(report.steps||[]),...fallback].slice(0,6)};
  }
  return {...base,starters:[...base.starters,
    {id:"ram-hardware",title:"RAM not detected",text:"My computer is not detecting the RAM after I installed it."},
    {id:"drive-hardware",title:"SSD missing",text:"My computer is not detecting my internal SSD drive."},
    {id:"no-signal-hardware",title:"Monitor says no signal",text:"My external monitor says no signal when my PC powers on."}],detect,createSession,nextQuestion,answer,explain,supportedTypes:[...(base.supportedTypes||[]),...cases.map(c=>c.name)]};
});
