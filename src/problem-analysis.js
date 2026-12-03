(function(root,factory){
  "use strict";
  const enhance=factory();
  if(typeof module==="object"&&module.exports)module.exports=enhance;
  if(root&&root.CaseClosedOffline)root.CaseClosedOffline=enhance(root.CaseClosedOffline);
})(typeof globalThis!=="undefined"?globalThis:null,function(){
"use strict";
function question(id,text,why,choices){
  return {id,text,why,choices:choices.map(([value,label])=>({value,label}))};
}
const packs=[
{
 id:"bluescreen",name:"Windows blue-screen / stop error",
 match:/\b(blue[\s-]?screen|bsod|stop[\s-]?code|critical_process_died|system_thread_exception|driver_irql_not_less_or_equal|0x000000[0-9a-f]{2})\b/i,
 questions:[question("when","When does the blue screen occur?","Timing helps identify whether it happens during startup or a specific workload.",[["startup","During startup"],["load","When running a particular app or game"],["random","At unpredictable times"]]),
 question("change","Did it begin after an update, driver change, or new device?","Recent changes provide clues but do not prove causation.",[["update","Yes, after a change"],["no","Not that I know of"],["unsure","I am not sure"]])],
 guide:s=>{
 const a=s.answers||{};
 const driver=a.change==="update"?"A changed driver or Windows update may be involved.":"A driver, hardware, memory, or Windows issue is possible.";
 return {title:"Windows stop error — investigate its exact code",why:driver+" A blue-screen symptom alone cannot identify which component failed.",
 steps:["Write down the exact stop code and when the system crashes. Do not share credentials or private documents.",
 "Open Windows Reliability Monitor (search for 'Reliability history') and inspect events at the crash time.",
 "If the problem started after an update, review the relevant device or Windows update using official Windows recovery instructions.",
 "If Windows remains usable, back up important work before more testing and check the manufacturer's official hardware and driver support."],
 verification:["Use the same activity that triggered the crash, then monitor for another occurrence.","Check Reliability Monitor for new critical events after retesting."]};
 }
},
{
 id:"bluetooth",name:"Bluetooth or wireless accessory problem",
 match:/\b(bluetooth|pairing|airpods|wireless headphones|wireless earbuds)\b/i,
 questions:[question("issue","What fails with Bluetooth?","Pairing failures differ from audio drops after a successful connection.",[["pair","Device will not pair"],["drop","It pairs but disconnects"],["audio","Connected but no sound"]]),
 question("scope","Do other Bluetooth accessories work with this computer?","This helps narrow the affected device.",[["others","Other accessories work"],["all","Other accessories also fail"],["unknown","I haven't tested"]])],
 guide:s=>{
 const a=s.answers||{};
 const title=a.issue==="drop"?"Bluetooth connection instability":a.issue==="pair"?"Bluetooth pairing failure":a.issue==="audio"?"Bluetooth audio routing":"Possible Bluetooth device or adapter issue";
 return {title,why:"The symptom points to Bluetooth communication or device selection. A driver or hardware cause cannot be confirmed from the report alone.",
 steps:["Check the accessory's power, charge level and pairing mode; make sure it is not actively connected to another device.",
 "Open Windows Settings → Bluetooth & devices and confirm Bluetooth is on and the device is listed.",
 "For audio devices, open Windows Settings → System → Sound and select the expected output device.",
 "If it keeps disconnecting, compare with a second Bluetooth accessory; look for official Bluetooth adapter driver updates through Windows Update or the device maker."],
 verification:["Reconnect and use the accessory for longer than the previous failure interval.","Test the original operation again and confirm whether sound or input remains stable."]};
 }
},
{
 id:"updates",name:"Windows update or installation failure",
 match:/\b(windows update|update stuck|updates? fail|updating windows|pending updates|installation failed|install error|update error|0x800[0-9a-f]{5})\b/i,
 questions:[question("stage","Where does the update fail?","Downloading, installing and restart failures need different checks.",[["download","While downloading"],["install","During installation"],["reboot","After restarting"]]),
 question("code","Do you see a Windows Update error code?","An exact error code helps identify the relevant official recovery guide.",[["yes","Yes, an error code is shown"],["none","No code appears"],["unsure","I can't find it"]])],
 guide:s=>({title:"Windows Update needs a targeted check",why:"An update error may involve storage, connectivity, services or a particular package. The specific error code and failing stage matter more than generic resets.",
 steps:["Open Settings → Windows Update → Update history and note the failed update and error code.",
 "Make sure there is adequate free disk space and a stable power supply before retrying.",
 "Use Windows Settings → System → Troubleshoot → Other troubleshooters → Windows Update if available on your version.",
 "Restart normally when prompted and retry the specific update. Avoid deleting Windows servicing folders or changing registry settings without an official procedure."],
 verification:["Return to Windows Update history and confirm the specific update reports installed successfully.","Check for a repeat of the same error on the next normal update check."]})
},
{
 id:"usb",name:"USB device or external drive problem",
 match:/\b(usb|flash drive|external drive|external hard drive|usb-c|device not recognized|usb device not recognized)\b/i,
 questions:[question("symptom","What is happening with the USB device?","Connection problems and missing drive letters are not the same.",[["notseen","Windows does not detect it"],["disconnect","It disconnects intermittently"],["files","I cannot access files on it"]]),
 question("scope","Does the device work in another USB port or computer?","This helps separate the USB port from the device itself.",[["yes","It works elsewhere"],["no","It fails elsewhere too"],["untested","I haven't tried"]])],
 guide:s=>({title:"USB connection or device-access issue",why:"The failure may involve the USB port, cable, device power, driver or file system; this report does not establish which.",
 steps:["Disconnect and reconnect the device safely; try a known-good cable or a different port if available.",
 "Open Windows Device Manager and look for the device or a warning icon; record the exact error without removing drivers blindly.",
 "If the device is a storage drive, inspect Disk Management only to confirm whether it appears. Do not initialize, format or partition a drive with important data.",
 "If files are valuable, avoid repeated writes and contact a data-recovery professional when appropriate."],
 verification:["Reconnect in the original port and confirm Windows recognizes the device reliably.","If it is a storage device, open an existing non-sensitive file without writing or formatting it."]})
},
{
 id:"display",name:"Display, flickering or black-screen issue",
 match:/\b(screen flicker|flickering screen|monitor flicker|display flicker|screen goes black|black screen while|no display|second monitor|external monitor|display not detected|screen flashing)\b/i,
 questions:[question("scope","Is the problem on the laptop's built-in screen or an external monitor?","The affected display changes the first safe checks.",[["external","External monitor"],["built","Built-in screen"],["both","Both displays"]]),
 question("timing","When does the image disappear or flicker?","This helps identify cable, startup and driver scenarios.",[["startup","During startup"],["apps","Inside certain apps"],["random","At random times"]])],
 guide:s=>({title:"Display signal or graphics issue",why:"Flicker or missing video can come from a monitor, cable, input selection, graphics driver or display hardware. The reported symptoms do not confirm a single cause.",
 steps:["For an external display, check monitor power and the selected input; reseat or swap the video cable if safe.",
 "Open Windows Settings → System → Display and confirm Windows detects the intended display and resolution.",
 "If the issue started after a graphics update, review the manufacturer or Windows Update driver options instead of installing unknown tools.",
 "If the image remains black before Windows starts, check the monitor and hardware connection separately from Windows software."],
 verification:["Use the same display and application for the amount of time that previously produced flicker.","Confirm the monitor remains detected through a normal restart."]})
},
{
 id:"battery",name:"Battery or charging issue",
 match:/\b(battery drain|battery life|battery dies|not charging|won.t charge|doesn.t charge|charging slow|plugged in not charging|laptop battery)\b/i,
 questions:[question("symptom","Which battery or charging issue do you see?","Charging and rapid discharge have different likely causes.",[["nocharge","Not charging when plugged in"],["drain","Battery drains very quickly"],["intermittent","Charging connects and disconnects"]]),
 question("charger","Are you using the original charger or a compatible replacement?","Power rating and cable compatibility can affect charging.",[["original","Original or confirmed compatible charger"],["other","Different charger or cable"],["unknown","I don't know"]])],
 guide:s=>({title:"Charging circuit, power adapter or battery behavior",why:"A charging symptom might involve the adapter, port, battery health or background load. This tool cannot measure battery wear directly from the problem description.",
 steps:["Check the charger connection, cable condition and wall outlet; do not use damaged cables or swollen batteries.",
 "Open Windows Settings → System → Power & battery and review battery usage if the computer is on.",
 "If charging is intermittent, test an appropriate manufacturer-supported power adapter rather than forcing a connector.",
 "If the laptop is unusually hot, swollen, or smells strange, stop charging it and seek qualified service."],
 verification:["Observe whether the battery percentage increases on a known-compatible charger.","Repeat the same typical battery-use period and compare the change in percentage."]})
},
{
 id:"thermal",name:"Overheating, high fan speed or heat",
 match:/\b(overheat(?:ing|s)?|too hot|hot to touch|fans? (?:are |is |keeps )?(?:loud|running)|temperature high|thermal thrott|burning smell)\b/i,
 questions:[question("when","When does it get hot?","Load-related heat and idle heat suggest different next checks.",[["idle","Even when nothing is open"],["load","During games or heavy work"],["startup","Immediately after turning it on"]]),
 question("warning","Has the computer shut itself off or shown a temperature warning?","Thermal shutdown requires extra caution.",[["yes","Yes, it shuts down or warns"],["no","No, it is just hot/noisy"],["unsure","Not sure"]])],
 guide:s=>({title:"Possible overheating or cooling problem",why:"Heat and fan noise can indicate heavy workload, blocked airflow or cooling trouble. Symptoms alone do not establish a failed component.",
 steps:["If there is smoke, swelling, burning smell or repeated thermal shutdown, power off and stop use until inspected.",
 "Place the device on a firm, ventilated surface; keep vents unobstructed and avoid soft bedding.",
 "Open Task Manager and check whether a process consistently uses high CPU while the system is idle.",
 "Check manufacturer support for fan diagnostics and cleaning guidance. Do not open a powered device."],
 verification:["Retest under the same workload and note whether unexpected shutdowns or temperature warnings recur.","Check whether high CPU activity persists when the machine should be idle."]})
},
{
 id:"storage",name:"Storage space or disk capacity",
 match:/\b(disk full|storage full|not enough (?:disk )?space|low disk|no space left|storage (?:almost )?full|c: drive (?:is )?(?:full|red)|free up space)\b/i,
 questions:[question("scope","What is filling up?","Different drives and applications require different cleanup.",[["windows","The Windows C: drive"],["external","An external drive"],["unknown","I am not sure"]]),
 question("cause","Have you noticed large files or a recent installation?","This helps find safe removable content before considering system changes.",[["downloads","Large downloads or videos"],["install","After installing an app or update"],["unknown","No obvious cause"]])],
 guide:s=>({title:"Low storage capacity — identify the safe space consumers",why:"Windows needs sufficient free disk space for updates and temporary files. The exact source of used space must be confirmed before deleting anything.",
 steps:["Open Settings → System → Storage and review which categories consume space.",
 "Review Downloads, Recycle Bin and large personal files yourself. Back up anything important before deleting.",
 "Use Windows Storage cleanup recommendations for temporary files; inspect the list before confirming.",
 "Avoid manually deleting unknown files from Windows, Program Files or system folders."],
 verification:["Reopen Windows Storage and record the free space after cleanup.","Repeat the specific update, installation or file save that previously failed due to space."]})
},
{
 id:"login",name:"Windows sign-in or account access",
 match:/\b(can.t (?:log|sign) in|cannot (?:log|sign) in|forgot password|forgot pin|locked out|sign.?in failed|password incorrect|windows hello|pin not available)\b/i,
 questions:[question("account","Which sign-in is failing?","Windows accounts and website accounts use different recovery processes.",[["windows","Windows laptop or PC login"],["online","Microsoft or another website account"],["unknown","Not sure"]]),
 question("message","What error appears?","The exact message determines the official recovery steps.",[["password","Incorrect password or PIN"],["network","Network or service unavailable"],["other","Another message or none"]])],
 guide:s=>({title:"Account sign-in issue — use official recovery",why:"Incorrect credentials, an offline account service or a damaged sign-in setting can look similar. This tool cannot verify account ownership.",
 steps:["Check Caps Lock, keyboard layout and network connection without sharing your password in Case Closed AI.",
 "For a Microsoft account, use the official Microsoft account recovery flow on a trusted browser or device.",
 "For an organization's account, contact its IT administrator; avoid bypassing device enrollment or security controls.",
 "Do not run password-reset scripts or disable account protections from unfamiliar websites."],
 verification:["Sign in through the normal supported method without sharing credentials.","Confirm the account stays signed in after a normal restart or session renewal."]})
},
{
 id:"camera",name:"Camera or webcam problem",
 match:/\b(webcam|camera not working|camera won.t|camera black|video call camera|built.in camera)\b/i,
 questions:[question("scope","Where does the camera fail?","One application's permissions can block a camera even when hardware works.",[["one","Only one app or video meeting"],["all","All camera apps"],["unknown","Not sure"]]),
 question("light","Does the camera indicator turn on?","An indicator can help narrow app access versus a disabled device.",[["yes","Yes"],["no","No"],["unknown","Not sure"]])],
 guide:s=>({title:"Camera permission, selection or device issue",why:"Video application selection, privacy permissions and disabled hardware are common factors; the report alone cannot identify which.",
 steps:["Open Windows Settings → Privacy & security → Camera and review the permission for the affected application.",
 "Open the built-in Windows Camera app to compare behavior without installing unknown apps.",
 "Check whether a physical camera privacy switch, shutter or device keyboard shortcut is engaged.",
 "If the camera fails in every app, check its status in Device Manager and the manufacturer's official update tools."],
 verification:["Open the originally affected video application and check whether the preview works.","Confirm the same camera is selected after closing and reopening the application."]})
},
{
 id:"browser",name:"Browser redirects, popups or page errors",
 match:/\b(browser redirect|redirects? to|random pop.?ups|browser hijack|homepage changed|browser tab(s)? keep|website won.t load|web page not loading|too many redirects|err_[a-z_]+)\b/i,
 questions:[question("scope","Does this happen on one website or many?", "A single-site failure differs from browser-wide changes.",[["one","One website"],["many","Many websites"],["unknown","Not sure"]]),
 question("change","Did you recently install a browser extension or app?", "New extensions are one possible cause of changed browser behavior.",[["yes","Yes"],["no","No"],["unknown","Not sure"]])],
 guide:s=>({title:"Browser page or extension behavior",why:"Unexpected tabs, redirects and page failures may be caused by a website, browser configuration or unwanted extension. This is not proof of malware.",
 steps:["Avoid clicking unexpected warnings asking you to download a cleaner or call a phone number.",
 "Review extensions in the browser's built-in Extensions screen and disable only ones you don't recognize after checking their publisher.",
 "Review notification permissions, homepage and default search settings in the browser.",
 "For repeated suspicious behavior, run your installed trusted security software (Windows Security) and review its findings."],
 verification:["Revisit the affected website in a normal browser window and confirm whether the issue recurs.","Confirm unwanted tabs or redirects no longer occur across repeated normal browsing."]})
},
{
 id:"keyboard",name:"Keyboard, mouse or touchpad issue",
 match:/\b(keyboard (?:not|stopped)|keys? (?:not|stopped) working|touchpad|trackpad|mouse (?:not|stopped)|cursor jumping|mouse pointer)\b/i,
 questions:[question("device","Which input device is affected?","The physical connection determines what to test.",[["keyboard","Keyboard"],["mouse","Mouse or touchpad"],["both","Both"]]),
 question("connection","Is it built in, wired USB or wireless?","USB, Bluetooth and built-in devices have different failure points.",[["built","Built into laptop"],["usb","Wired USB"],["wireless","Wireless"]])],
 guide:s=>({title:"Input device connection or settings",why:"A stuck key, disabled touchpad, unstable wireless connection or driver problem can cause similar input symptoms.",
 steps:["Check whether the problem occurs in multiple programs, not just one text field.",
 "For USB input, try a different known-good port; for wireless input, check battery and pairing.",
 "On a laptop, review the manufacturer keyboard shortcut that toggles the touchpad.",
 "Use the Windows built-in on-screen keyboard or accessibility settings temporarily if ordinary input is unusable."],
 verification:["Repeat the originally affected key, gesture or mouse operation multiple times.","Confirm the input remains stable after reopening the affected program."]})
},
{
 id:"sync",name:"OneDrive or cloud-file synchronization",
 match:/\b(onedrive|cloud sync|sync(?:ing)? (?:stuck|failed)|files not syncing|sync error|backup sync)\b/i,
 questions:[question("symptom","What is wrong with synchronization?","Upload failures and missing cloud files require different checks.",[["stuck","Files are stuck uploading"],["missing","Files appear missing"],["login","I can't sign in to sync"]]),
 question("network","Can other websites load normally?","A network outage can explain cloud synchronization failures.",[["yes","Yes"],["no","No"],["unknown","Not sure"]])],
 guide:s=>({title:"Cloud synchronization or account state",why:"A missing file may be online-only, in a different account or awaiting sync. It is not safe to delete local folders while this is uncertain.",
 steps:["Check that the correct cloud account is signed in and review the application's sync status and errors.",
 "Confirm internet access and whether cloud storage is full.",
 "Look for the file in the provider's official web interface and recycle bin before moving or deleting anything.",
 "Avoid unlinking or deleting a sync folder until important files are backed up and their cloud status is confirmed."],
 verification:["Check that a small non-sensitive test file syncs and appears in the official cloud interface.","Recheck the originally missing or stuck file in its expected location."]})
}
];
const original=null;
return function enhance(base){
 if(!base||typeof base.createSession!=="function")throw Error("Offline investigation engine not loaded.");
 const oldCreate=base.createSession.bind(base);
 const oldDetect=base.detect.bind(base);
 const oldNext=base.nextQuestion.bind(base);
 const oldAnswer=base.answer.bind(base);
 const oldExplain=base.explain.bind(base);
 function detect(text){
  const s=String(text||"");
  for(const pack of packs){
   if(pack.match.test(s))return {id:pack.id,name:pack.name,confidence:"moderate",method:"Offline symptom match"};
  }
  return oldDetect(text);
 }
 function createSession(text,evidence){
  const session=oldCreate(text,evidence);
  session.profile=detect(session.symptom);
  session.contextClues=[];
  const errorCode=session.symptom.match(/\b(?:0x[0-9a-f]{6,10}|[a-z_]{4,35}_exception|error code[\s:]+[a-z0-9-]+)\b/i);
  if(errorCode)session.contextClues.push("You reported an error identifier: "+errorCode[0].slice(0,80));
  const interval=session.symptom.match(/\b(?:every|after)\s+\d+\s*(?:seconds?|minutes?|hours?)\b/i);
  if(interval)session.contextClues.push("You described a repeat interval: "+interval[0]);
  if(/\b(after (?:an? )?(?:update|driver|install)|since (?:an? )?(?:update|driver|install))\b/i.test(session.symptom))session.contextClues.push("You mentioned a recent software or driver change.");
  return session;
 }
 function nextQuestion(session){
  const pack=packs.find(x=>x.id===session?.profile?.id);
  if(!pack)return oldNext(session);
  const q=pack.questions.find(x=>!(x.id in (session.answers||{})));
  return q||null;
 }
 function answer(session,id,value){
  const pack=packs.find(x=>x.id===session?.profile?.id);
  if(!pack)return oldAnswer(session,id,value);
  const q=nextQuestion(session);
  if(!q||q.id!==id)throw Error("This question is no longer active.");
  if(!q.choices.some(x=>x.value===value))throw Error("Choose one of the offered answers.");
  session.answers[id]=value;return nextQuestion(session);
 }
 function explain(session){
  const pack=packs.find(x=>x.id===session?.profile?.id);
  const report=pack?pack.guide(session):oldExplain(session);
  if(!pack)return {...report,
    contextClues:session.contextClues||[],
    supported:session.profile.id!=="general",
    reasonedFrom:"Your typed symptoms and answers, not an AI model"};
  const attention=(session.evidence||[]).filter(x=>x.status==="attention");
  return {
   summary:"Your report matches the "+pack.name.toLowerCase()+" troubleshooting guide. "+
     (attention.length?"You also attached "+attention.length+" OS measurement(s) requiring attention.":"No cause has been confirmed by a native scan."),
   hypothesis:{title:report.title,reason:report.why},steps:report.steps.slice(0,6),
   verification:report.verification.slice(0,4),verified:attention,
   certainty:"Possible cause — not yet confirmed",source:"Offline curated troubleshooting",
   supported:true,contextClues:session.contextClues||[],
   reasonedFrom:"Your typed symptoms and answers, not an AI model"
  };
 }
 return {...base,detect,createSession,nextQuestion,answer,explain,
   supportedTypes:packs.map(p=>p.name)};
};
});