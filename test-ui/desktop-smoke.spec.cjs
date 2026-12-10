const {test,expect}=require("@playwright/test");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const url=pathToFileURL(path.resolve(__dirname,"..","index.html")).href;
async function navigateTo(page,route){
 const button=page.locator('button[data-route="'+route+'"]');
 if(!await button.isVisible())await page.locator('#nav-more').click();
 await button.click();
}
async function openDetails(page,id){
 const details=page.locator('#'+id);
 if(!await details.evaluate(element=>element.open))await details.locator(':scope > summary').click();
}
async function assertReloadedRecord(page,symptom){
 const state=await page.evaluate(()=>({
  stored:JSON.parse(localStorage.getItem('ccai-cases-v1')||'[]').map(record=>record.report),
  loaded:typeof cases==='undefined'?null:cases.map(record=>record.report),
  active:document.querySelector('button[data-route].active')?.dataset.route,
  screen:document.querySelector('#app')?.textContent?.slice(0,1600)
 }));
 expect(state.stored,'Persisted storage after reload: '+JSON.stringify(state)).toContain(symptom);
 expect(state.loaded,'Renderer record snapshot after reload: '+JSON.stringify(state)).toContain(symptom);
}

test.beforeEach(async ({page})=>{
  await page.addInitScript(()=>{
    if(!new URLSearchParams(location.search).has("show-tour"))localStorage.setItem("caseClosedFirstRunTour_v2","done");
    window.__cloudAvailable=false;
    window.__localPayloads=[];
    window.__cloudPayloads=[];
    window.caseClosedDevice={
      capabilities:async()=>({native:true,platform:"win32",platformName:"Windows",defenderQuickScan:true,
        defenderHistory:true,windowsSecurity:true,publisherSignature:true,readOnlyHealthChecks:true,
        fileReview:true,fileTrash:true,backgroundMonitoring:true}),
      companionAction:async action=>({message:"Companion action: "+action+" opened."}),
      shieldSetupStatus:async()=>({available:true,port:47863,
        browsers:[{id:"chrome",label:"Google Chrome"},{id:"edge",label:"Microsoft Edge"}],
        storeListings:{chrome:null,edge:null},paired:window.__shieldConnected?
          [{browser:"chrome",extensionId:"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",connected:true,lastSeen:new Date().toISOString()}]:[]}),
      shieldNewCode:async()=>({code:"643211",expiresAt:new Date(Date.now()+300000).toISOString()}),
      shieldOpenManager:async(browser)=>({message:"Opened "+browser+" extension settings."}),
      shieldOpenStore:async(browser)=>({message:"Opened official "+browser+" listing."}),
      localStatus:async()=>window.__ollamaRunning===false?{running:false,installed:[],message:"Ollama is not running."}:
        {running:true,installed:window.__ollamaInstalled?["qwen3.5:4b","qwen3.5:9b"]:[],
        message:window.__ollamaInstalled?"Ollama and Qwen3.5 available.":"Ollama is running. Download Qwen3.5."},
      localPull:async(model)=>{window.__ollamaInstalled=true;return {installed:true,model};},
      localInvestigate:async payload=>{
        if(!window.__ollamaInstalled)throw Error("Model not installed");
        window.__localPayloads.push(JSON.parse(JSON.stringify(payload)));
        return {mode:"local",model:payload.model,
          summary:"Your Wi-Fi problem may be specific to the Windows network adapter.",
          likely_cause:"Possible laptop Wi-Fi adapter issue",
          why:"The other devices work while this laptop drops the connection, which points toward a device-specific problem.",
          confidence:"moderate",
          steps:["Check your Wi-Fi adapter in Windows Settings.","Review manufacturer-approved driver updates."],
          verification:["Stay connected longer than the usual five-minute dropout interval."],
          question:"Does this happen on a different Wi-Fi network?",options:["Yes","No"]};
      },
      openOllamaDownload:async()=>{},
      onLocalProgress:()=>()=>{},
      cloudStatus:async()=>({configured:window.__cloudAvailable,available:window.__cloudAvailable,message:window.__cloudAvailable?"Live AI is online.":"Live AI not configured."}),
      cloudInvestigate:async(payload)=>{
        if(!payload.consent)throw new Error("Consent required");
        window.__cloudPayloads.push(JSON.parse(JSON.stringify(payload)));
        return {mode:"live",summary:"Your laptop's connection is unstable when other devices remain online.",
          likely_cause:"Likely device Wi-Fi driver or adapter issue",
          why:"Only this computer drops and your phone remains connected, so the laptop's wireless adapter is a likely starting point.",
          confidence:"moderate",steps:["Check the adapter status in Windows Settings.","Update using the computer manufacturer's official driver."],
          verification:["Connect for longer than the usual drop interval."],question:"Did this start after a driver update?",options:["Yes","No"]};
      },
      scan:async()=>({scannedAt:new Date().toISOString(),checks:[
        {id:"disk-0",title:"Storage (C:)",status:"attention",summary:"Storage is low",evidence:"5% free",nextStep:"Check Storage settings",source:"Win32_LogicalDisk"},
        {id:"memory",title:"Memory",status:"ok",summary:"Memory is available",evidence:"35% free",nextStep:"No action",source:"OS memory"}]}),
      requestDefenderQuickScan:async()=>({message:"Defender scan requested. Review Windows Security."}),
      aiStatus:async()=>({configured:false}),aiConfigure:async()=>({configured:true}),
      monitorStatus:async()=>({background:false,notifications:true,autoStart:false,startupSupported:true,monitor:{issues:[],history:{available:true,detections:[]},checkedAt:null}}),
      monitorNow:async()=>({background:false,notifications:true,autoStart:false,startupSupported:true,monitor:{issues:[],history:{available:true,detections:[]},checkedAt:new Date().toISOString()}}),
      monitorSettings:async options=>({...options,startupSupported:true,monitor:{issues:[],history:{available:true,detections:[]}}}),
      inspectFile:async()=>({name:"example.txt",path:"C:\\Users\\Tester\\example.txt",sha256:"abc123",reasons:["No Defender detection"],classification:"Not classified as malicious",canRecycle:true}),
      recycleFile:async()=>({moved:false}),
      listHeldFiles:async()=>window.__heldFiles||[],
      holdFile:async()=>{
        window.__heldFiles=[{id:"11111111-1111-4111-8111-111111111111",name:"example.txt",originalPath:"C:\\Users\\Tester\\Downloads\\example.txt",sha256:"abc123",heldAt:new Date().toISOString()}];
        return {moved:true,message:"File held for review."};
      },
      restoreHeldFile:async id=>{window.__heldFiles=(window.__heldFiles||[]).filter(x=>x.id!==id);return {restored:true,message:"File restored."};},
      onShowPage:()=>{}
    };
  });
  const errors=[];page.on("pageerror",error=>errors.push(error.message));
  await page.goto(url);
  expect(errors).toEqual([]);
});

async function finishDiagnosticQuestions(page){
  for(let i=0;i<3;i++){
    const choices=page.locator('[data-answer-value]');
    await expect(choices.first()).toBeVisible();
    await choices.first().click();
  }
  await expect(page.locator('[data-answer-value]')).toHaveCount(0);
}

async function answerQuestions(page,values){
  for(const value of values)await page.locator('[data-answer-value="'+value+'"]').click();
  await expect(page.locator('[data-answer-value]')).toHaveCount(0);
}

async function expectMethodology(page){
  const stages=page.locator('.method-stage[data-workflow-stage]');
  await expect(stages).toHaveCount(6);
  expect(await stages.evaluateAll(nodes=>nodes.map(node=>node.dataset.workflowStage))).toEqual([
    'identify','theory','test','plan','verify','document'
  ]);
  const titles=[/Identify the problem/i,/Establish a theory of probable cause/i,
    /Test the theory to determine the cause/i,/Establish a plan of action/i,
    /Verify full.system functionality/i,/Document findings/i];
  for(let i=0;i<titles.length;i++)await expect(stages.nth(i).getByRole('heading').first()).toContainText(titles[i]);
  await expect(page.getByRole('heading',{name:'Six suggested checks',exact:true})).toBeVisible();
  await expect(page.locator('.recommended-checks > li')).toHaveCount(6);
}

async function recordAttempt(page,index,result){
  await page.locator('[data-attempt-index="'+index+'"]').check();
  await page.locator('[data-action-result="'+index+'"]').fill(result);
}

async function documentResolution(page){
  await page.locator('#smart-theory-result').fill('A controlled comparison reproduced the fault and supported the proposed cause.');
  await page.locator('#smart-plan-notes').fill('Applied the documented fix with the owner’s permission and preserved the previous configuration.');
  await recordAttempt(page,0,'Completed this check and recorded the before-and-after result.');
  await page.locator('#smart-verification-notes').fill('Repeated the original task after restarting; the symptom did not recur during the observation interval.');
}

async function savedCases(page){
  return page.evaluate(()=>JSON.parse(localStorage.getItem('ccai-cases-v1')||'[]'));
}

async function readDownload(download){
  return require('node:fs/promises').readFile(await download.path(),'utf8');
}

test("typed issue can attach OS evidence and use reliable offline steps without Qwen3.5",async({page})=>{
  await navigateTo(page,'smart');
  await page.locator("#smart-report").fill("My laptop is very slow when I open programs.");
  await openDetails(page,'case-evidence-options');
  await page.locator("#smart-evidence-scan").click();
  await expect(page.getByText("Storage is low").first()).toBeVisible();
  await expect(page.locator("#smart-report")).toHaveValue("My laptop is very slow when I open programs.");
  await page.locator("#smart-begin").click();
  await expect(page.getByText("Actual measurements attached to this case")).toBeVisible();
  await expect(page.getByText("Storage is low").first()).toBeVisible();
  await finishDiagnosticQuestions(page);
  await expect(page.getByText("Six suggested checks")).toBeVisible();
});
test("Shield setup assistant detects browsers, offers safe unpublished fallback and verifies pairing",async({page})=>{
  await openDetails(page,'home-tools');
  await page.locator("#shield-home").click();
  await expect(page.getByText("Choose your browser")).toBeVisible();
  await expect(page.getByText(/Detected: Google Chrome, Microsoft Edge/)).toBeVisible();
  await expect(page.getByText("Developer-preview installation")).toBeVisible();
  await expect(page.locator("#shield-store")).toHaveCount(0);
  await expect(page.getByText("manifest.json")).toBeVisible();
  await page.locator("#shield-folder").click();
  await expect(page.getByText("Companion action: shield opened.")).toBeVisible();
  await page.locator("#shield-manager").click();
  await expect(page.getByText("Opened chrome extension settings.")).toBeVisible();
  await page.locator("#shield-code").click();
  await expect(page.getByText("643211")).toBeVisible();
  await expect(page.getByText(/Not connected \(or browser closed\)/)).toBeVisible();
  await page.evaluate(()=>{window.__shieldConnected=true});
  await page.locator("#shield-check").click();
  await expect(page.getByText(/Connected and recently checked in/)).toBeVisible();
  await page.getByRole("button",{name:"Open website preview"}).click();
  await expect(page.getByText("Companion action: preview opened.")).toBeVisible();
  await navigateTo(page,'smart');
  await expect(page.locator("#smart-report")).toBeVisible();
});
test("unrelated questions are stopped before local or cloud AI invocation",async({page})=>{
  await navigateTo(page,'smart');
  await page.locator("#smart-report").fill("Please write a chocolate cake recipe for me on my computer.");
  await page.locator("#smart-begin").click();
  await expect(page.getByRole("alert")).toContainText("only helps with computer");
  await expect(page.locator("#smart-report")).toBeVisible();
  expect(await page.evaluate(()=>({local:window.__localPayloads,cloud:window.__cloudPayloads}))).toEqual({local:[],cloud:[]});
});
test("type a custom issue, download Qwen3.5, and receive grounded local AI guidance",async({page})=>{
  await navigateTo(page,'smart');
  await openDetails(page,'case-ai-options');
  await expect(page.locator("#local-download")).toBeVisible();
  await page.locator("#smart-report").fill("My laptop's Wi-Fi drops every five minutes, but my phone works.");
  await page.locator("#local-download").click();
  await expect(page.locator("#smart-local-begin")).toBeVisible();
  await page.locator("#smart-local-begin").click();
  await finishDiagnosticQuestions(page);
  await page.locator("#smart-local-begin").click();
  await expect(page.getByText("Possible laptop Wi-Fi adapter issue")).toBeVisible();
  await expect(page.getByText("Review manufacturer-approved driver updates.")).toBeVisible();
  await expect(page.getByText(/LOCAL QWEN3\.5 EXPLANATION/)).toBeVisible();
  await page.locator('[data-cloud-answer="0"]').click();
  await expect(page.getByText("Possible laptop Wi-Fi adapter issue")).toBeVisible();
});
test("Ollama not running shows a real Windows install action, with offline fallback",async({page})=>{
  await page.evaluate(()=>{window.__ollamaRunning=false;});
  await navigateTo(page,'smart');
  await openDetails(page,'case-ai-options');
  await page.locator("#local-refresh").click();
  await expect(page.locator("#local-install-ollama")).toBeVisible();
  await expect(page.locator("#smart-begin")).toBeVisible();
  await page.locator("#smart-report").fill("My Windows update gets stuck when installing.");
  await page.locator("#smart-begin").click();
  await finishDiagnosticQuestions(page);
  await expect(page.getByText("Windows Update needs a targeted check")).toBeVisible();
});
test("first-run tutorial opens the Shield setup assistant directly",async({page})=>{
 await page.evaluate(()=>localStorage.removeItem("caseClosedFirstRunTour_v2"));
 await page.goto(url+"?show-tour=1");
 await expect(page.getByRole("dialog")).toBeVisible();
 for(let i=0;i<5;i++)await page.locator("#tour-next").click();
 await expect(page.getByText("Set up browser protection.")).toBeVisible();
 await page.locator("#tour-open-shield").click();
 await expect(page.getByText("Choose your browser")).toBeVisible();
});
test("guided tutorial is skippable and can be restarted from sidebar",async({page})=>{
  await navigateTo(page,'tour');
  await expect(page.getByRole("dialog",{name:"Getting started with Case Closed AI"})).toBeVisible();
  await expect(page.getByText("Meet your device detective.")).toBeVisible();
  for(let i=0;i<6;i++)await page.locator("#tour-next").click();
  await expect(page.getByText("Verify the fix, then close the case.")).toBeVisible();
  await page.locator("#tour-next").click();
  await expect(page.locator("#smart-report")).toBeVisible();
  await navigateTo(page,'tour');
  await expect(page.getByRole("dialog",{name:"Getting started with Case Closed AI"})).toBeVisible();
  await page.locator("#tour-skip").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("typed problem can reach live AI with explicit consent and get tailored steps",async({page})=>{
  await page.evaluate(()=>{window.__cloudAvailable=true});
  await navigateTo(page,'smart');
  await openDetails(page,'case-ai-options');
  await expect(page.locator("#smart-cloud-begin")).toBeVisible();
  await page.locator("#smart-report").fill("My laptop's Wi-Fi keeps cutting out but my phone works.");
  await page.locator("#smart-cloud-begin").click();
  await expect(page.getByText(/QUESTION 1 OF 3/)).toBeVisible();
  // A new case entry is still available, and explicitly agreeing enables an actual request.
  page.once("dialog",dialog=>dialog.accept());
  await page.locator("#smart-restart").click();
  await page.locator("#smart-report").fill("My laptop's Wi-Fi keeps cutting out but my phone works.");
  await page.locator("#smart-cloud-begin").click();
  await finishDiagnosticQuestions(page);
  await page.locator("#cloud-consent").check();
  await page.locator("#smart-cloud-begin").click();
  await expect(page.getByText("Likely device Wi-Fi driver or adapter issue")).toBeVisible();
  await expect(page.getByText("AI FOLLOW-UP QUESTION")).toBeVisible();
  await expect(page.getByText("Update using the computer manufacturer's official driver.")).toBeVisible();
});
test("typing your own symptom leads to relevant adaptive questions and specific steps",async ({page})=>{
  await page.locator("#open").click();
  await expect(page.locator("#smart-report")).toBeVisible();
  await expect(page.locator("#ai-key")).toHaveCount(0);
  await page.locator("#smart-report").fill("My Wi-Fi disconnects every 10 minutes and only this laptop is affected.");
  await page.locator("#smart-begin").click();
  await expect(page.getByText("When your Wi-Fi drops, are other devices affected?")).toBeVisible();
  await page.locator('[data-answer-value="only"]').click();
  await expect(page.getByText("Does the computer disconnect on another Wi-Fi network too?")).toBeVisible();
  await page.locator('[data-answer-value="all"]').click();
  await page.locator('[data-answer-value]').first().click();
  await expect(page.getByText("Possible computer Wi-Fi adapter or driver issue")).toBeVisible();
  await expect(page.getByText("Six suggested checks")).toBeVisible();
  await expect(page.locator('[data-workflow-stage="verify"]')).toBeVisible();
  await page.locator("#smart-open-reason").fill("Connection still drops; waiting for permission to test another network.");
  await page.locator("#smart-notfixed").click();
  await expect(page.getByText("Saved to your local casebook.")).toBeVisible();
});
test("typed Windows Update problem produces guidance after three questions",async ({page})=>{
  await navigateTo(page,'smart');
  const report=page.locator("#smart-report");
  await report.fill("Windows update fails at 90 percent with error 0x80070005.");
  await page.locator("#smart-begin").click();
  await finishDiagnosticQuestions(page);
  await expect(page.getByText("Windows Update needs a targeted check")).toBeVisible();
  await expect(page.getByText("Six suggested checks")).toBeVisible();
  await expect(page.getByText(/Open Settings → Windows Update/)).toBeVisible();
  await expect(page.getByText(/0x80070005/).first()).toBeVisible();
});
test("typing a novel Bluetooth symptom asks three questions before cause",async ({page})=>{
  await navigateTo(page,'smart');
  await page.locator("#smart-report").fill("My Bluetooth headset keeps disconnecting every five minutes.");
  await page.locator("#smart-begin").click();
  await expect(page.getByText(/QUESTION 1 OF 3/)).toBeVisible();
  await page.locator('[data-answer-value="drop"]').click();
  await page.locator('[data-answer-value]').first().click();
  await page.locator('[data-answer-value]').first().click();
  await expect(page.getByText("Bluetooth connection instability")).toBeVisible();
});
test("unknown typed symptom gives honest limitation and accepts extra free text",async ({page})=>{
  await navigateTo(page,'smart');
  await page.locator("#smart-report").fill("My computer has an unusual problem: a blue rectangle emits a strange tone.");
  await page.locator("#smart-begin").click();
  await finishDiagnosticQuestions(page);
  await expect(page.getByText("Issue needs more investigation")).toBeVisible();
  await expect(page.getByText(/not matched a specific troubleshooting guide/i)).toBeVisible();
  await openDetails(page,'case-refine-options');
  await page.locator("#smart-more").fill("Actually I see a Windows blue screen stop code 0x0000007E.");
  page.once("dialog",dialog=>dialog.accept());
  await page.locator("#smart-refine").click();
  await finishDiagnosticQuestions(page);
  await expect(page.getByText("Windows stop error — investigate its exact code")).toBeVisible();
});
test("suggested starting point prefills issue and asks specific questions",async ({page})=>{
  await navigateTo(page,'smart');
  await page.locator('[data-starter="2"]').click();
  await expect(page.getByText("What made you think this file was suspicious?")).toBeVisible();
  await expect(page.getByText(/file I don't recognize/i)).toBeVisible();
});
test("scan evidence can open a case without requiring a key",async ({page})=>{
  await navigateTo(page,'scan');
  await page.locator("#scan-now").click();
  await expect(page.getByText("Storage is low").first()).toBeVisible();
  await page.locator("[data-investigate]").first().click();
  await expect(page.locator("#smart-report")).toHaveValue(/Storage/);
  await page.locator("#smart-begin").click();
  await expect(page.locator("#smart-restart")).toBeVisible();
});
test("Windows capabilities keep Defender scan and detection-history controls available",async({page})=>{
  await navigateTo(page,'scan');
  await expect(page.locator('#defender-request')).toBeVisible();
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#defender-request').click();
  await expect(page.getByText('Defender scan requested. Review Windows Security.')).toBeVisible();
  await navigateTo(page,'alerts');
  await expect(page.getByRole('heading',{name:'Microsoft Defender detection history'})).toBeVisible();
});
test("alerts and file review controls are connected",async ({page})=>{
  await navigateTo(page,'alerts');
  await expect(page.locator("#alert-save")).toBeVisible();
  await page.locator("#alert-refresh").click();
  await page.locator("#file-inspect").click();
  await expect(page.getByText("example.txt").first()).toBeVisible();
  await page.locator("#file-recycle").click();
  await expect(page.getByText("No change was made.")).toBeVisible();
});
test("verification checklist must be completed before a case can be marked resolved",async ({page})=>{
  await navigateTo(page,'smart');
  await page.locator('#smart-report').fill("My Wi-Fi disconnects all the time at home.");
  await page.locator('#smart-begin').click();
  await page.locator('[data-answer-value="all"]').click();
  await page.locator('[data-answer-value="wifi"]').click();
  await page.locator('[data-answer-value]').first().click();
  await expect(page.locator('#smart-fixed')).toBeDisabled();
  const steps=page.locator('.verify-step');
  const count=await steps.count();
  expect(count).toBeGreaterThan(0);
  for(let i=0;i<count;i++)await steps.nth(i).check();
  await expect(page.locator('#smart-fixed')).toBeDisabled();
  await documentResolution(page);
  await expect(page.locator('#smart-fixed')).toBeEnabled();
  await page.locator('#smart-fixed').click();
  await expect(page.getByText('Saved to your local casebook.')).toBeVisible();
});
test("review vault requires explicit action and supports restore",async ({page})=>{
  await navigateTo(page,'alerts');
  await expect(page.locator('#alert-save')).toBeVisible();
  await page.locator('#file-inspect').click();
  await page.locator('#file-hold').click();
  await expect(page.getByText('File held for review.')).toBeVisible();
  await expect(page.locator('.tag').filter({hasText:'HELD FILE'})).toBeVisible();
  await page.locator('[data-restore-id]').click();
  await expect(page.getByText('File restored.')).toBeVisible();
});
test("update log and casebook are navigable",async ({page})=>{
  await navigateTo(page,'updates');
  await expect(page.getByText("Version 0.6.0")).toBeVisible();
  await navigateTo(page,'cases');
  await page.locator("#newcase").click();
  await expect(page.locator("#smart-report")).toBeVisible();
});
// These are synthetic browser scenarios. The native bridge above is deliberately mocked;
// physical hardware repairs, real Ollama output, and Windows integration are separate acceptance work.
const hardwareScenarios=[
 {id:'IT-01',name:'desktop external power',symptom:'My PC has no power',shortcut:'PC will not turn on',
  answers:['none','desktop','no'],cause:'External power delivery needs checking',
  lead:/outlet|PSU switch|power cord/i,includes:/desktop|PSU/i},
 {id:'IT-02',name:'laptop charging path',symptom:'My laptop stopped turning on',shortcut:'PC will not turn on',
  answers:['none','laptop','yes'],cause:'Laptop charging or internal power fault',
  lead:/charger|adapter|charging/i,includes:/laptop|charging indicator/i},
 {id:'IT-03',name:'RAM changed module',symptom:'My PC beeps after I added new RAM',shortcut:'RAM not detected',
  answers:['beeps','yes','yes'],cause:'New RAM compatibility or seating issue',
  lead:/original|compatible|supported|support/i,includes:/POST|beep/i},
 {id:'IT-04',name:'SATA HDD absent from firmware',symptom:'My hard drive is missing after reboot',shortcut:'HDD missing',
  answers:['bios','yes','sata'],cause:'SATA connection, power or drive detection fault',
  lead:/SATA|data|backed.up/i,includes:/SATA.*(?:data|power)|(?:data|power).*SATA/i},
 {id:'IT-05',name:'NVMe SSD missing only in Windows',symptom:'My computer does not detect my new SSD',shortcut:'SSD missing',
  answers:['windows','no','nvme'],cause:'Windows storage visibility or controller issue',
  lead:/Disk Management|Device Manager|Windows/i,includes:/NVMe|M\.2/i},
 {id:'IT-06',name:'display cable substitution',symptom:'Monitor says no signal',shortcut:'Monitor says no signal',
  answers:['yes','yes','cable'],cause:'Original display cable or cable connection',
  lead:/cable/i,includes:/same.*(?:input|monitor)|original.*cable/i}
];

for(const scenario of hardwareScenarios){
 for(const entry of ['typed','shortcut']){
  test(scenario.id+' '+entry+': '+scenario.name,async({page})=>{
   await navigateTo(page,'smart');
   if(entry==='typed'){
    await page.locator('#smart-report').fill(scenario.symptom);
    await page.locator('#smart-begin').click();
   }else await page.getByRole('button',{name:scenario.shortcut,exact:true}).click();
   await expect(page.getByText('QUESTION 1 OF 3')).toBeVisible();
   await expect(page.locator('.recommended-checks')).toHaveCount(0);
   await answerQuestions(page,scenario.answers);
   await expectMethodology(page);
   await expect(page.getByText(scenario.cause,{exact:true}).first()).toBeVisible();
   await expect(page.locator('.recommended-checks > li').first()).toContainText(scenario.lead);
   await expect(page.locator('.recommended-checks')).toContainText(scenario.includes);
   const answers=page.locator('[data-workflow-stage="identify"]');
   await expect(answers).toContainText(entry==='typed'?scenario.symptom:/.+/);
   await expect(page.locator('#smart-fixed')).toBeDisabled();
  });
 }
}

test('monitor without power changes both the likely cause and the leading checks',async({page})=>{
 await navigateTo(page,'smart');
 await page.getByRole('button',{name:'Monitor says no signal',exact:true}).click();
 await answerQuestions(page,['no','no','no']);
 await expect(page.getByText('Both devices lack power',{exact:true}).first()).toBeVisible();
 await expect(page.locator('.recommended-checks > li').first()).toContainText(/power|outlet/i);
 const checks=await page.locator('.recommended-checks').innerText();
 expect(checks).toMatch(/stop|escalate|service/i);
 expect(checks).not.toMatch(/reseat the video cable|update.*graphics driver/i);
});

test('USB storage receives external checks instead of internal drive reseating',async({page})=>{
 await navigateTo(page,'smart');
 await page.locator('#smart-report').fill('My external USB hard drive keeps disappearing.');
 await page.locator('#smart-begin').click();
 await answerQuestions(page,['sometimes','yes','usb']);
 const checks=await page.locator('.recommended-checks').innerText();
 expect(checks).toMatch(/USB.*(?:cable|port)|(?:cable|port).*USB/i);
 expect(checks).not.toMatch(/reseat.*(?:SATA|M\.2|NVMe)|(?:SATA|M\.2|NVMe).*reseat/i);
 expect(checks).toMatch(/do not.*(?:format|initialize)|avoid.*(?:format|initializ)/i);
});

test('a case cannot be saved open without a reason or an observed result for an attempted check',async({page})=>{
 await navigateTo(page,'smart');
 await page.locator('#smart-report').fill('My computer stopped turning on');
 await page.locator('#smart-begin').click();
 await answerQuestions(page,['none','desktop','no']);
 if(await page.locator('#smart-notfixed').isEnabled())await page.locator('#smart-notfixed').click();
 expect(await savedCases(page)).toHaveLength(0);
 await expect(page.getByText('Saved to your local casebook.')).toHaveCount(0);
 const reason='Power indicator remains off; a qualified technician must inspect the desktop before further work.';
 const result='A known-working outlet supplied a test lamp, but the PC power indicator remained off.';
 await page.locator('#smart-open-reason').fill(reason);
 await page.locator('[data-attempt-index="0"]').check();
 if(await page.locator('#smart-notfixed').isEnabled())await page.locator('#smart-notfixed').click();
 expect(await savedCases(page)).toHaveLength(0);
 await page.locator('[data-action-result="0"]').fill(result);
 await page.locator('#smart-notfixed').click();
 await expect(page.getByText('Saved to your local casebook.')).toBeVisible();
 await page.reload();
 await assertReloadedRecord(page,'My computer stopped turning on');
 await navigateTo(page,'cases');
 await expect(page.locator('.saved-case')).toContainText(reason);
 await expect(page.locator('.saved-case')).toContainText(result);
 const [record]=await savedCases(page);
 expect(record.openReason).toBe(reason);
 expect(record.attemptedSteps).toEqual([0]);
 expect(record.actionResults['0']).toBe(result);
 expect(record.status).toMatch(/open/i);
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('[data-ticket-download]').first().click()]);
 const ticket=await readDownload(download);
 expect(ticket).toContain(reason);
 expect(ticket).toContain(result);
 expect(ticket).toContain('My computer stopped turning on');
});

test('resolved monitor case survives reload with exact answers, attempts, observations and verification in its export',async({page})=>{
 const symptom='Monitor says no signal';
 const theory='The original HDMI cable failed on this monitor and input; replacing only that cable restored the image.';
 const plan='Replace the failed HDMI cable, retain HDMI input 1, and label the replacement.';
 const observation='Same PC, monitor and HDMI input 1: original cable had no image; replacement cable displayed the desktop.';
 const retest='Restarted the same PC twice with the replacement cable; the original monitor showed the desktop both times.';
 const notes='Synthetic UI acceptance record; physical laptop rehearsal is a separate check.';
 await navigateTo(page,'smart');
 await page.locator('#smart-report').fill(symptom);
 await page.locator('#smart-begin').click();
 await answerQuestions(page,['yes','yes','cable']);
 await expectMethodology(page);
 await expect(page.locator('#smart-fixed')).toBeDisabled();
 for(const checkbox of await page.locator('.verify-step').all())await checkbox.check();
 await expect(page.locator('#smart-fixed')).toBeDisabled();
 await page.locator('#smart-theory-result').fill(theory);
 await page.locator('#smart-plan-notes').fill(plan);
 await recordAttempt(page,0,observation);
 await page.locator('#smart-tech-notes').fill(notes);
 await page.locator('#smart-verification-notes').fill(retest);
 await expect(page.locator('#smart-fixed')).toBeEnabled();
 await page.locator('#smart-fixed').click();
 await expect(page.getByText('Saved to your local casebook.')).toBeVisible();
 await expect(page.locator('#smart-tech-notes')).not.toBeEditable();
 await expect(page.locator('[data-action-result="0"]')).not.toBeEditable();
 const before=await savedCases(page);
 expect(before).toHaveLength(1);
 expect(before[0].report).toBe(symptom);
 expect(before[0].status).toMatch(/^Resolved/);
 expect(before[0].likelyCause).toBe('Original display cable or cable connection');
 expect(before[0].attemptedSteps).toEqual([0]);
 expect(before[0].actionResults['0']).toBe(observation);
 expect(before[0].theoryTestResult).toBe(theory);
 expect(before[0].planNotes).toBe(plan);
 expect(before[0].verificationNotes).toBe(retest);
 expect(before[0].verificationChecks).toEqual([0,1]);
 expect(before[0].stages.map(stage=>stage.id)).toEqual(['identify','theory','test','plan','verify','document']);
 expect(JSON.stringify(before[0])).toContain('Yes, the monitor menu works');
 expect(JSON.stringify(before[0])).toContain('A different cable restored the picture');
 const [liveDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#smart-download-ticket').click()]);
 const liveTicket=await readDownload(liveDownload);
 await page.reload();
 await navigateTo(page,'cases');
 expect(await savedCases(page)).toEqual(before);
 const card=page.locator('.saved-case').first();
 await expect(card).toContainText(symptom);
 await expect(card).toContainText(observation);
 await expect(card).toContainText(retest);
 const [download]=await Promise.all([page.waitForEvent('download'),card.locator('[data-ticket-download]').click()]);
 const savedTicket=await readDownload(download);
 expect(savedTicket).toBe(liveTicket);
 for(const value of [symptom,theory,plan,observation,retest,notes,'Yes, the monitor menu works','A different cable restored the picture'])expect(savedTicket).toContain(value);
 expect(savedTicket).toMatch(/Resolved/);
 expect(savedTicket).not.toMatch(/\bcomparison: cable\b/);
});

test('technician can export an open ticket and re-export the same recorded details after saving',async({page})=>{
 await navigateTo(page,'smart');
 await page.locator('#smart-report').fill('My computer is not detecting RAM after an upgrade.');
 await page.locator('#smart-begin').click();
 await answerQuestions(page,['beeps','yes','untested']);
 const note='Recorded the manufacturer POST pattern; waiting for a known-compatible replacement module.';
 await page.locator('#smart-tech-notes').fill(note);
 await page.locator('#smart-open-reason').fill('Compatible test RAM is unavailable; escalate to school IT.');
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#smart-download-ticket').click()]);
 const initial=await readDownload(download);
 expect(initial).toContain(note);
 expect(initial).toMatch(/POSSIBLE CAUSES/);
 expect(initial).toContain('Establish a theory of probable cause');
 expect(initial).toContain('Test the theory to determine the cause');
 expect(initial).toContain('  6. ');
 await page.locator('#smart-notfixed').click();
 await navigateTo(page,'cases');
 const [saved]=await Promise.all([page.waitForEvent('download'),page.locator('[data-ticket-download]').first().click()]);
 const exported=await readDownload(saved);
 expect(exported).toContain(note);
 expect(exported).toContain('Compatible test RAM is unavailable; escalate to school IT.');
 expect(exported).toContain('My computer is not detecting RAM after an upgrade.');
});

for(const mode of ['local','cloud']){
 test(mode+' AI receives the original three readable answers and retains them on follow-up',async({page})=>{
  await page.evaluate(selected=>{
   window.__ollamaInstalled=selected==='local';
   window.__cloudAvailable=selected==='cloud';
  },mode);
  await navigateTo(page,'smart');
  await page.locator('#smart-report').fill('Monitor says no signal');
  await page.locator('#smart-begin').click();
  await answerQuestions(page,['yes','yes','cable']);
  await openDetails(page,'case-ai-options');
  if(mode==='cloud')await page.locator('#cloud-consent').check();
  await page.locator(mode==='local'?'#smart-local-begin':'#smart-cloud-begin').click();
  const field=mode==='local'?'__localPayloads':'__cloudPayloads';
  let payloads=await page.evaluate(key=>window[key],field);
  expect(payloads).toHaveLength(1);
  expect(payloads[0].symptom).toBe('Monitor says no signal');
  expect(payloads[0].answers).toEqual([
   {question:expect.stringMatching(/monitor.*(?:menu|power)/i),answer:'Yes, the monitor menu works'},
   {question:expect.stringMatching(/computer.*power/i),answer:'Yes, fans/lights start'},
   {question:expect.stringMatching(/single display change restored the picture/i),answer:'A different cable restored the picture'}
  ]);
  await page.locator('[data-cloud-answer="0"]').click();
  payloads=await page.evaluate(key=>window[key],field);
  expect(payloads).toHaveLength(2);
  expect(payloads[1].answers.slice(0,3)).toEqual(payloads[0].answers);
  expect(payloads[1].answers[3]).toEqual({question:expect.any(String),answer:'Yes'});
 });
}

test('optional AI cannot relabel an action that already has an observed result',async({page})=>{
 await page.evaluate(()=>{window.__ollamaInstalled=true;});
 await navigateTo(page,'smart');
 await page.locator('#smart-report').fill('My Wi-Fi disconnects all the time at home.');
 await page.locator('#smart-begin').click();
 await page.locator('[data-answer-value="all"]').click();
 await page.locator('[data-answer-value="wifi"]').click();
 await page.locator('[data-answer-value]').first().click();
 const original=await page.locator('[data-attempt-index="0"]').locator('..').innerText();
 const verification=await page.locator('.verify-step').evaluateAll(nodes=>nodes.map(node=>node.parentElement.textContent.trim()));
 const observation='Other devices lost Wi-Fi at the same time; recorded before requesting an AI explanation.';
 await recordAttempt(page,0,observation);
 await openDetails(page,'case-ai-options');
 await page.locator('#smart-local-begin').click();
 await expect(page.locator('[data-attempt-index="0"]').locator('..')).toHaveText(original);
 await expect(page.locator('[data-attempt-index="0"]')).toBeChecked();
 await expect(page.locator('[data-action-result="0"]')).toHaveValue(observation);
 expect(await page.locator('.verify-step').evaluateAll(nodes=>nodes.map(node=>node.parentElement.textContent.trim()))).toEqual(verification);
});
