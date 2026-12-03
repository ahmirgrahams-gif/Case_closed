(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CaseClosedOffline=api;
})(typeof globalThis!=="undefined"?globalThis:null,function(){
  "use strict";
  const starters=[
    {id:"wifi",title:"My Wi-Fi keeps disconnecting",text:"My Wi-Fi keeps disconnecting every few minutes."},
    {id:"slow",title:"My computer is very slow",text:"My computer is running slowly and takes a long time to open programs."},
    {id:"security",title:"I found a suspicious file",text:"I found a file I don't recognize and I'm worried it might be unsafe."},
    {id:"crash",title:"An app keeps crashing",text:"An application keeps crashing when I try to use it."},
    {id:"printer",title:"My printer won't print",text:"My printer is connected but nothing prints."},
    {id:"internet",title:"I have no internet",text:"My computer is connected but I cannot reach any websites."},
    {id:"power",title:"My computer won't start",text:"My computer won't turn on when I press the power button."}
  ];
  const definitions=[
    {id:"update",name:"Windows Update",pattern:/\b(windows\s*update\s*(?:fail|stuck|error)|update\s*(?:fail|stuck|error)|0x8007[0-9a-f]{4}|install(?:ation)?\s+error)\b/i,score:25},
    {id:"bsod",name:"Windows stop or blue-screen error",pattern:/\b(blue\s*screen|bsod|stop\s*code|0x000000[0-9a-f]{2}|system_service_exception|critical_process_died)\b/i,score:26},
    {id:"bluetooth",name:"Bluetooth connection",pattern:/\b(bluetooth|pair(?:ing|ed)?\s+(?:my\s+)?(?:headset|headphone|speaker|mouse))\b/i,score:25},
    {id:"storage",name:"Storage space or drive",pattern:/\b(disk\s*full|low\s*(?:disk|storage)\s*space|drive\s*(?:missing|full|not detected)|hard\s*drive|ssd\s*(?:error|missing|not found))\b/i,score:24},
    {id:"browser",name:"Browser or website",pattern:/\b(chrome|edge\s+browser|firefox|browser\s*(?:crash|slow|redirect|hijack)|websites?\s*(?:redirect|won.t load))\b/i,score:21},
    {id:"battery",name:"Battery or charging",pattern:/\b(battery|not\s+charging|won.t\s+charge|charger\s*(?:not|isn.t)\s+working)\b/i,score:23},
    {id:"usb",name:"USB or peripheral device",pattern:/\b(usb|flash\s*drive|external\s*drive|device\s+not\s+recognized|peripheral)\b/i,score:22},
    {id:"camera",name:"Camera or webcam",pattern:/\b(webcam|camera\s*(?:not|won.t|doesn.t|isn.t)\s+working|camera\s+error)\b/i,score:23},
    {id:"wifi",name:"Intermittent Wi-Fi",pattern:/\b(wi[\s-]?fi|wireless|internet|network)\b/i,sub:/\b(disconnect|drop|intermit|cut(s)? out|keeps losing|every few minute)/i,score:12},
    {id:"security",name:"Unknown or suspicious file",pattern:/\b(suspicious|virus|malware|trojan|ransomware|infect|unknown file|unrecognized file|strange file|defender alert|don.t recognize|unsafe file|file.*worried)\b/i,score:10},
    {id:"printer",name:"Printer",pattern:/\b(print|printer|paper jam|ink cartridge)\b/i,score:9},
    {id:"crash",name:"Application problem",pattern:/\b(crash|freez(e|ing)|won't open|not responding|keeps clos|app error|application error)\b/i,score:8},
    {id:"slow",name:"Slow computer",pattern:/\b(slow|lag(g(y|ing))?|takes forever|sluggish|performance|long to boot)\b/i,score:8},
    {id:"power",name:"Won't start or power on",pattern:/\b(won't turn on|won.t start|does not start|doesn't boot|black screen|no power|won't power)\b/i,score:9},
    {id:"audio",name:"Sound",pattern:/\b(no sound|no audio|speaker|headphone|microphone|mic not working)\b/i,score:9},
    {id:"internet",name:"Internet connection",pattern:/\b(internet|network|website|browser|dns|cannot connect|can't connect|no connection|offline)\b/i,score:6}
  ];
  const QUESTIONS={
    update:[
      {id:"update_stage",text:"What happens when Windows Update runs?",why:"Failure codes and the phase of installation help distinguish permissions, download, and restart issues.",choices:[["error","It fails and shows an error code"],["stuck","It gets stuck at a percentage"],["restart","It fails during restart or installation"]]},
      {id:"update_scope",text:"Have you already tried the Windows Update troubleshooter?",why:"This keeps us from recommending the same first step repeatedly.",choices:[["yes","Yes, and it didn't fix it"],["no","No, not yet"],["unsure","I'm not sure"]]}
    ],
    bluetooth:[
      {id:"bt_symptom",text:"What happens with the Bluetooth device?",why:"Disconnection and initial pairing failures have different causes.",choices:[["drop","It connects, then keeps dropping"],["pair","It will not pair at all"],["audio","It pairs but does not work correctly"]]},
      {id:"bt_scope",text:"Does the same accessory work with another device?",why:"This helps identify whether the Windows adapter or the accessory is more likely involved.",choices:[["yes","Yes, it works on another device"],["no","No, it fails elsewhere too"],["unknown","I haven't tested"]]}
    ],
    bsod:[
      {id:"stop_frequency",text:"When does the blue screen happen?",why:"Timing helps distinguish startup failures from a specific device driver or workload.",choices:[["startup","During startup"],["activity","While using a specific app or device"],["random","At unpredictable times"]]},
      {id:"stop_code",text:"Have you written down the exact stop code?",why:"An exact stop code is a stronger clue than a general crash description.",choices:[["yes","Yes, I can add it below"],["no","No, I haven't captured it"],["unknown","It disappears too quickly"]]}
    ],
    storage:[
      {id:"disk_scope",text:"Is the issue low free space or a drive that disappears?",why:"Storage capacity and drive-detection problems require different next steps.",choices:[["full","The drive is full"],["missing","The drive sometimes disappears"],["slow","The drive is unusually slow"]]}
    ],
    browser:[
      {id:"browser_scope",text:"Is it happening in only one browser?",why:"This distinguishes browser settings and extensions from a wider network issue.",choices:[["one","One browser only"],["all","Multiple browsers"],["unknown","I haven't tried another browser"]]}
    ],
    battery:[
      {id:"power_symptom",text:"Which battery or charging issue are you seeing?",why:"Rapid drain and charging failures need different checks.",choices:[["drain","Battery runs down too quickly"],["charge","The laptop will not charge"],["heat","It gets unusually hot"]]}
    ],
    usb:[
      {id:"usb_scope",text:"Does the device work in another USB port or computer?",why:"This separates a likely port or driver issue from the peripheral itself.",choices:[["other","It works elsewhere"],["none","It fails everywhere"],["unknown","I haven't tested"]]}
    ],
    camera:[
      {id:"camera_scope",text:"Is the camera unavailable in one app or all apps?",why:"App permissions are different from device or driver failures.",choices:[["one","Only one app"],["all","Every app"],["unknown","I don't know"]]}
    ],
    wifi:[
      {id:"scope",text:"When your Wi-Fi drops, are other devices affected?",why:"This helps distinguish a device problem from a router or internet-service issue.",choices:[["all","Yes, other devices also disconnect"],["only","No, only this computer"],["unknown","I haven't checked"]]},
      {id:"networks",when:a=>a.scope==="only",text:"Does the computer disconnect on another Wi-Fi network too?",why:"A problem across networks makes a device or driver issue more plausible.",choices:[["all","Yes, on multiple networks"],["one","Only on my usual network"],["untested","I haven't tried"]]},
      {id:"timing",when:a=>a.scope!=="only",text:"What happens when the connection drops?",why:"A Wi-Fi disconnect and an internet outage are different problems.",choices:[["wifi","Wi-Fi shows disconnected"],["internet","Wi-Fi stays connected, but sites fail"],["unknown","I'm not sure"]]}
    ],
    internet:[
      {id:"scope",text:"Are other devices on the same network able to reach websites?",why:"This narrows the problem to one device or the shared connection.",choices:[["others","Yes, other devices work"],["all","No devices work"],["unknown","I'm not sure"]]},
      {id:"type",text:"What does the computer show?",why:"An active connection without internet needs different checks from no Wi-Fi connection.",choices:[["none","Not connected to a network"],["connected","Connected, no internet"],["some","Only certain websites fail"]]}
    ],
    slow:[
      {id:"when",text:"When does it feel slowest?",why:"The timing helps distinguish startup load, general resource pressure, and app-specific issues.",choices:[["startup","When starting Windows"],["always","All the time"],["app","Only in one program"]]},
      {id:"change",text:"Did the slowdown start after a change?",why:"Recent updates or installations can provide clues, but don't prove the cause.",choices:[["update","After an update or installation"],["gradual","It got worse gradually"],["unknown","Not sure"]]}
    ],
    security:[
      {id:"source",text:"What made you think this file was suspicious?",why:"A verified Defender detection is stronger evidence than an unfamiliar filename.",choices:[["defender","Windows Security showed an alert"],["unknown","I don't recognize the file"],["download","It appeared after a download"],["other","Something else"]]},
      {id:"action",text:"Has Windows Security already quarantined or removed anything?",why:"A past detection may have been resolved already.",choices:[["removed","Yes, it says action taken"],["active","No, it says action needed"],["unknown","I can't tell"]]}
    ],
    crash:[
      {id:"scope",text:"Does the problem happen in one program or several?",why:"A single affected app and a system-wide freeze call for different tests.",choices:[["one","Only one application"],["many","Several applications"],["unknown","I'm not sure"]]},
      {id:"error",text:"What happens when it fails?",why:"An error message is useful evidence; sudden closure may need event-log inspection.",choices:[["message","An error message appears"],["close","It closes unexpectedly"],["freeze","It freezes or stops responding"]]}
    ],
    printer:[
      {id:"connection",text:"How is the printer connected?",why:"USB and network printers have different failure points.",choices:[["wifi","Wi-Fi / network"],["usb","USB cable"],["unknown","I'm not sure"]]},
      {id:"symptom",text:"What do you see when you try to print?",why:"This distinguishes a connection problem from a physical printer or queue issue.",choices:[["offline","Printer is offline"],["queue","Jobs are stuck in the queue"],["physical","Paper jam or printer error"],["blank","Job completes but no page appears"]]}
    ],
    power:[
      {id:"response",text:"What happens when you press the power button?",why:"No power is different from a computer that starts but cannot load Windows.",choices:[["none","No lights, sound, or fan"],["lights","Lights or fan turn on, but screen is blank"],["windows","It starts but Windows won't load"]]},
      {id:"device",text:"Is this a laptop or a desktop computer?",why:"The safe first power checks depend on the device.",choices:[["laptop","Laptop"],["desktop","Desktop"],["unknown","Not sure"]]}
    ],
    audio:[
      {id:"scope",text:"Where is sound not working?",why:"This helps isolate an output device versus all audio.",choices:[["all","No sound anywhere"],["headset","Only my headphones or headset"],["app","Only one app"]]},
      {id:"change",text:"Did the problem begin after anything changed?",why:"A device swap or update can change the default audio output.",choices:[["update","After a Windows or app update"],["device","After plugging in or pairing a device"],["unknown","Not sure"]]}
    ],
    general:[
      {id:"impact",text:"Which part of the computer is affected?",why:"This is a starting point when the description does not match a known diagnostic pattern.",choices:[["network","Internet or Wi-Fi"],["apps","Programs or performance"],["hardware","Power, screen, or hardware"],["other","Something else"]]},
      {id:"timing",text:"When did the problem start?",why:"Recent changes may help narrow the investigation.",choices:[["recent","After an update or new installation"],["gradual","It developed over time"],["unknown","I'm not sure"]]}
    ]
  };
  const norm=s=>String(s||"").trim().slice(0,1400);
  function detect(symptom){
    const text=norm(symptom);
    let best={id:"general",name:"Unclassified problem",score:0};
    for(const item of definitions){
      if(!item.pattern.test(text))continue;
      let score=item.score;
      if(item.sub && item.sub.test(text))score+=10;
      if(item.id==="internet"&&/\b(disconnect|drop)/i.test(text))score-=3;
      if(score>best.score)best={id:item.id,name:item.name,score};
    }
    return {id:best.id,name:best.name,confidence:best.score>=15?"moderate":best.score>=8?"low":"unknown"};
  }
  function createSession(symptom,evidence=[]){
    const s=norm(symptom);
    if(s.length<10)throw new Error("Describe what happens in at least 10 characters.");
    return {id:Date.now(),symptom:s,profile:detect(s),answers:{},
      evidence:Array.isArray(evidence)?evidence.filter(e=>e&&typeof e.title==="string").slice(0,10).map(e=>({
        id:String(e.id||"").slice(0,50),title:String(e.title).slice(0,100),
        summary:String(e.summary||"").slice(0,220),status:String(e.status||"unknown").slice(0,20),
        source:String(e.source||"OS diagnostics").slice(0,100)
      })):[]};
  }
  function getQuestions(session){
    const profile=session?.profile?.id||"general";
    const q=QUESTIONS[profile]||QUESTIONS.general;
    return q.filter(x=>!x.when||x.when(session.answers||{}));
  }
  function nextQuestion(session){
    return getQuestions(session).find(q=>!(q.id in (session.answers||{})))||null;
  }
  function answer(session,questionId,value){
    const question=nextQuestion(session);
    if(!question || question.id!==questionId)throw new Error("Question is no longer active.");
    if(!question.choices.some(c=>c[0]===value))throw new Error("Choose one of the available answers.");
    session.answers[questionId]=value;
    return nextQuestion(session);
  }
  function explain(session){
    const a=session.answers||{}, kind=session.profile.id;
    const hypothesis={title:"More information needed",reason:"These observations do not identify a confirmed root cause."};
    const steps=[],verification=[];
    const add=(s,v)=>{steps.push(...s);verification.push(...v);};
    let summary="Based on what you reported, these are safe checks to try. A root cause is not yet confirmed.";
    if(kind==="update"){
      hypothesis.title="Windows Update needs a targeted check";
      hypothesis.reason="A Windows update failure can involve servicing components, permissions, free space, or connectivity. An exact error code and failure phase help narrow it; none is confirmed yet.";
      add(["Open Settings → Windows Update → Update history and note the failed update name and full error code.","Run Settings → System → Troubleshoot → Other troubleshooters → Windows Update if your Windows version offers it.","Check free space on your system drive and restart once if Windows indicates an update is pending.","If the same update fails again, record the exact code before following Microsoft's official troubleshooting guidance."],
        ["Retry the same update; verify Windows Update reports successful installation and no repeat error."]);
    }else if(kind==="bluetooth"){
      hypothesis.title=a.bt_symptom==="drop"?"Bluetooth connection instability":"Possible Bluetooth device or adapter issue";
      hypothesis.reason="The pairing behavior and whether the accessory works on another device determine which end of the connection needs attention.";
      add(["Open Windows Settings → Bluetooth & devices and check that Bluetooth is enabled.","Charge the accessory and test it close to the computer to rule out battery or distance issues.","For a device that pairs but repeatedly disconnects, check Windows Update and the PC maker's official Bluetooth driver support.","If safe, remove that Bluetooth pairing in Windows and pair the accessory again."],
        ["Use the accessory for longer than the usual failure interval and confirm it stays connected."]);
    }else if(kind==="bsod"){
      hypothesis.title="Windows stop error — investigate its exact code";
      hypothesis.reason="A stop error can result from a driver, hardware, or system fault. The stop code and crash timing are necessary evidence; a single description cannot identify the cause.";
      add(["Record the full stop code and any driver filename from the blue screen.","Open Windows Reliability Monitor to find the matching crash time and details.","Check Windows Update and the hardware manufacturer's official updates before changing drivers.","Back up important files before any extensive system repair; avoid deleting system files or disabling protections."],
        ["Confirm the original operation no longer triggers a stop error over repeated attempts."]);
    }else if(kind==="storage"){
      hypothesis.title=a.disk_scope==="missing"?"Drive connection or detection problem":"Storage space or disk-health issue";
      hypothesis.reason="A missing drive and a nearly full drive are different failure modes; Windows Disk Management and storage measurements can help distinguish them.";
      add(["Open Settings → System → Storage and check which drive has low free space.","If the drive is missing, open Disk Management to see whether Windows detects it; do not initialize or format a drive containing important data.","Back up important documents before making significant storage changes.","Use Windows Storage recommendations; review anything proposed for deletion before acting."],
        ["Recheck the original drive's availability and free space."]);
    }else if(kind==="browser"){
      hypothesis.title="Browser configuration, extension, or site issue";
      hypothesis.reason="A problem limited to one browser can be related to that browser's settings or add-ons; multiple browsers failing may indicate a wider network or OS issue.";
      add(["Test the same website in another trusted browser to isolate the problem.","Update the affected browser using its built-in update feature.","Review recently added browser extensions and site permissions; do not install unknown cleanup tools.","If pages redirect unexpectedly, review Chrome/Edge Safe Browsing warnings and Windows Security."],
        ["Repeat the same website visit and confirm the problem no longer occurs."]);
    }else if(kind==="battery"){
      hypothesis.title=a.power_symptom==="charge"?"Possible charging or power-delivery issue":"Battery usage or health issue";
      hypothesis.reason="Battery drain, overheating and charging failures have different causes; the reported symptom guides which checks to start with.";
      add(["Check the power adapter and cable for visible damage; stop using damaged or overheating equipment.","Open Windows Settings → System → Power & battery to review battery usage and power mode.","Check for manufacturer-approved firmware and battery diagnostics.","If the battery is swollen or extremely hot, stop using the device and get professional service."],
        ["Observe the same charging or discharge pattern after safe changes."]);
    }else if(kind==="usb"){
      hypothesis.title="USB port, driver or peripheral issue";
      hypothesis.reason="A device working in another port or PC can help isolate the original connection path.";
      add(["Safely eject storage devices before swapping ports.","Try a different direct USB port (not a hub), then compare on another trusted computer if appropriate.","Check Device Manager for error symbols and review official manufacturer driver support.","Do not format or initialize an unrecognized storage device containing important files."],
        ["Reconnect the same accessory to the original port and confirm the error does not recur."]);
    }else if(kind==="camera"){
      hypothesis.title="Camera permissions or driver issue";
      hypothesis.reason="A camera failing only in one application may indicate app access settings; a system-wide failure needs a device-level check.";
      add(["Open Settings → Privacy & security → Camera and check access for the affected application.","Close other video-call applications that might be using the camera.","If the camera is missing across apps, inspect Device Manager and official manufacturer driver updates."],
        ["Reopen the original application and verify the camera preview appears consistently."]);
    }else     if(kind==="wifi"){
      if(a.scope==="all"){hypothesis.title="Shared router or internet-service issue";hypothesis.reason="Multiple devices reportedly lose access, making one computer's driver less likely.";add(["Check your router's internet indicator and your provider's outage page.","If safe for everyone using it, restart the router once and check its connection status."],["Use two devices for at least as long as a typical drop interval."]);}
      else if(a.scope==="only"&&a.networks==="all"){hypothesis.title="Possible computer Wi-Fi adapter or driver issue";hypothesis.reason="Only this computer is reportedly affected on multiple networks.";add(["Open Windows Settings → Network & internet and confirm the Wi-Fi adapter is enabled.","Look for Wi-Fi adapter or driver updates in Windows Update or the computer manufacturer's official support site."],["Stay connected on two different known-good networks longer than the usual disconnect interval."]);}
      else {hypothesis.title="Device-to-router Wi-Fi connection issue";hypothesis.reason="The reported symptoms do not yet separate network, signal, and device causes.";add(["Move near your router and test whether the drops stop.","Compare behavior on a second device and, if practical, another network."],["Retest the same Wi-Fi connection for longer than the usual disconnect interval."]);}
    }else if(kind==="internet"){
      if(a.scope==="all"){hypothesis.title="Shared network or provider connection";hypothesis.reason="Other devices also reportedly cannot access websites.";add(["Check your ISP's official service-status page using mobile data.","Check that your router shows an internet connection; only reboot if doing so is safe."],["Try loading the same websites on two devices after the connection recovers."]);}
      else {hypothesis.title=a.type==="some"?"Website or DNS-specific issue":"Possible device connectivity issue";hypothesis.reason="Your answers suggest narrowing the device network connection before changing settings.";add(["Open Windows network status and note whether it reports internet access.","Try two trusted websites, then compare on a second device."],["Confirm the original sites load reliably and stay connected."]);}
    }else if(kind==="slow"){
      hypothesis.title=a.when==="startup"?"High startup workload":a.when==="app"?"App-specific performance bottleneck":"Possible resource or storage pressure";
      hypothesis.reason="The timing you reported helps prioritize what to measure, but does not prove a cause.";
      add(["Open Task Manager and observe CPU, Memory, and Disk while the slowdown occurs.","Check free storage in Windows Settings → System → Storage.","If one program is affected, review its official updates and requirements."],["Repeat the same slow operation and compare how long it takes; record before/after timing."]);
    }else if(kind==="security"){
      hypothesis.title=a.source==="defender"?"Windows Security reported a potential threat":"Unrecognized file; malicious status not established";
      hypothesis.reason=a.source==="defender"?"A Defender alert is evidence to investigate, but check whether it was already remediated.":"An unfamiliar filename, alone, does not establish malware.";
      add(["Open Windows Security → Virus & threat protection → Protection history and read the detection and action status.","Use the trusted built-in Microsoft Defender scan if available.","Do not execute or open an unfamiliar file to test it."],["Confirm Windows Security shows no unresolved detections after the official scan completes."]);
    }else if(kind==="crash"){
      hypothesis.title=a.scope==="one"?"Possible application-specific failure":"Possible system-wide application or resource issue";
      hypothesis.reason="The scope and failure mode are user-reported clues, not a confirmed crash diagnosis.";
      add(["Write down the full error message, if any, without sharing personal information.","Check the affected application's official update or repair options.","Use Windows Reliability Monitor to inspect the time of the failure."],["Repeat the same steps that previously triggered the crash and confirm the app remains stable."]);
    }else if(kind==="printer"){
      hypothesis.title=a.connection==="usb"?"Possible local connection or queue issue":"Possible printer network, queue, or device issue";
      hypothesis.reason="The connection type and printer status guide which checks are relevant.";
      add(["Check the printer's screen/status light for errors, paper jams, or low supplies.","Confirm the correct printer is selected and check the Windows print queue.","For network printers, confirm the computer and printer are connected to the intended network."],["Print a test page and the same document that previously failed."]);
    }else if(kind==="power"){
      hypothesis.title=a.response==="none"?"Possible power-delivery issue":a.response==="lights"?"Display or boot-stage issue":"Windows startup issue";
      hypothesis.reason="Your description identifies which stage of startup appears to fail.";
      add(["Check the power cable/charger and visible power indicators; use a known-good wall socket.","Disconnect unneeded external peripherals and retry once.","If Windows begins loading but fails, use official Windows recovery instructions rather than deleting files."],["Confirm the computer boots normally more than once without repeated failures."]);
    }else if(kind==="audio"){
      hypothesis.title=a.scope==="app"?"Possible per-app audio routing issue":"Possible audio output or device selection issue";
      hypothesis.reason="Your answers narrow where sound is missing, but no audio hardware test was performed.";
      add(["Check the active playback device in Windows Settings → System → Sound.","Test sound from a trusted built-in source and compare with another app.","If using headphones, reconnect them and check whether the output device changes."],["Play the same sound through the originally affected app/device."]);
    }else{
      const mapped={network:"Internet connection",apps:"Application problem",hardware:"Won't start or power on"};
      hypothesis.title="Issue needs more investigation";
      hypothesis.reason="The description did not match a confident symptom pattern. Avoiding a guess is safer than forcing a category.";
      add(["Note the exact error, timing, and what changed before it began.","If the problem persists, run a basic device health scan and attach its observations to this case.","Use the manufacturer's official troubleshooting resources for your device."],["Reproduce the original problem under the same conditions after a safe change."]);
    }
    const linked=session.evidence.filter(e=>e.status==="attention");
    if(linked.length){
      summary="This case includes "+linked.length+" real device-check result(s) marked for review. These may be relevant, but are not proof of the cause.";
    }
    const code=(session.symptom.match(/\b0x[0-9a-f]{6,8}\b/i)||[])[0];
    const contextClues=[];
    if(code)contextClues.push("Exact Windows error code reported: "+code.toUpperCase()+".");
    const supported=kind!=="general";
    return {summary,hypothesis,steps:steps.slice(0,5),verification:verification.slice(0,3),
      verified:session.evidence.filter(e=>e.status==="attention"),source:"Offline symptom-guided rules",
      supported,contextClues,certainty:"Unconfirmed hypothesis"};
  }
  const qView=q=>q?{id:q.id,text:q.text,why:q.why,choices:q.choices.map(([value,label])=>({value,label}))}:null;
  return {starters,detect,createSession,nextQuestion:session=>qView(nextQuestion(session)),answer,explain};
});