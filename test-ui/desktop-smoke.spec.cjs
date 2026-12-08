const {test,expect}=require("@playwright/test");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const url=pathToFileURL(path.resolve(__dirname,"..","index.html")).href;
test.beforeEach(async ({page})=>{
  await page.addInitScript(()=>{
    if(!new URLSearchParams(location.search).has("show-tour"))localStorage.setItem("caseClosedFirstRunTour_v2","done");
    window.__cloudAvailable=false;
    window.caseClosedDevice={
      capabilities:async()=>({native:true,platform:"win32",defenderQuickScan:true}),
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

test("typed issue can attach OS evidence and use reliable offline steps without Qwen3.5",async({page})=>{
  await page.locator('button[data-route="smart"]').click();
  await page.locator("#smart-report").fill("My laptop is very slow when I open programs.");
  await page.locator("#smart-evidence-scan").click();
  await expect(page.getByText("Storage is low").first()).toBeVisible();
  await expect(page.locator("#smart-report")).toHaveValue("My laptop is very slow when I open programs.");
  await page.locator("#smart-begin").click();
  await expect(page.getByText("Actual measurements attached to this case")).toBeVisible();
  await expect(page.getByText("Storage is low").first()).toBeVisible();
  await finishDiagnosticQuestions(page);
  await expect(page.getByText("Six troubleshooting steps (in order)")).toBeVisible();
});
test("Shield setup assistant detects browsers, offers safe unpublished fallback and verifies pairing",async({page})=>{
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
  await page.locator('button[data-route="smart"]').click();
  await expect(page.locator("#smart-report")).toBeVisible();
});
test("unrelated questions are stopped before local or cloud AI invocation",async({page})=>{
  await page.locator('button[data-route="smart"]').click();
  await page.locator("#smart-report").fill("Please write a chocolate cake recipe for me on my computer.");
  await page.locator("#smart-begin").click();
  await expect(page.getByRole("alert")).toContainText("only helps with computer");
  await expect(page.locator("#smart-report")).toBeVisible();
});
test("type a custom issue, download Qwen3.5, and receive grounded local AI guidance",async({page})=>{
  await page.locator('button[data-route="smart"]').click();
  await expect(page.locator("#local-download")).toBeVisible();
  await page.locator("#smart-report").fill("My laptop's Wi-Fi drops every five minutes, but my phone works.");
  await page.locator("#local-download").click();
  await expect(page.locator("#smart-local-begin")).toBeVisible();
  await page.locator("#smart-local-begin").click();
  await finishDiagnosticQuestions(page);
  await page.locator("#smart-local-begin").click();
  await expect(page.getByText("Possible laptop Wi-Fi adapter issue")).toBeVisible();
  await expect(page.getByText("Review manufacturer-approved driver updates.")).toBeVisible();
  await expect(page.getByText(/LOCAL QWEN3\.5 INVESTIGATION/)).toBeVisible();
  await page.locator('[data-cloud-answer="0"]').click();
  await expect(page.getByText("Possible laptop Wi-Fi adapter issue")).toBeVisible();
});
test("Ollama not running shows a real Windows install action, with offline fallback",async({page})=>{
  await page.evaluate(()=>{window.__ollamaRunning=false;});
  await page.locator('button[data-route="smart"]').click();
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
  await page.locator('button[data-route="tour"]').click();
  await expect(page.getByRole("dialog",{name:"Getting started with Case Closed AI"})).toBeVisible();
  await expect(page.getByText("Meet your device detective.")).toBeVisible();
  for(let i=0;i<6;i++)await page.locator("#tour-next").click();
  await expect(page.getByText("Verify the fix, then close the case.")).toBeVisible();
  await page.locator("#tour-next").click();
  await expect(page.locator("#smart-report")).toBeVisible();
  await page.locator('button[data-route="tour"]').click();
  await expect(page.getByRole("dialog",{name:"Getting started with Case Closed AI"})).toBeVisible();
  await page.locator("#tour-skip").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("typed problem can reach live AI with explicit consent and get tailored steps",async({page})=>{
  await page.evaluate(()=>{window.__cloudAvailable=true});
  await page.locator('button[data-route="smart"]').click();
  await expect(page.locator("#smart-cloud-begin")).toBeVisible();
  await page.locator("#smart-report").fill("My laptop's Wi-Fi keeps cutting out but my phone works.");
  await page.locator("#smart-cloud-begin").click();
  await expect(page.getByText(/QUESTION 1 OF 3/)).toBeVisible();
  // A new case entry is still available, and explicitly agreeing enables an actual request.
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
  await page.getByRole("button",{name:/Describe your problem/i}).click();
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
  await expect(page.getByText("Six troubleshooting steps (in order)")).toBeVisible();
  await expect(page.getByText("Verify the original problem")).toBeVisible();
  await page.locator("#smart-notfixed").click();
  await expect(page.getByText("Saved to your local casebook.")).toBeVisible();
});
test("typed Windows Update problem produces guidance after three questions",async ({page})=>{
  await page.locator('button[data-route="smart"]').click();
  const report=page.locator("#smart-report");
  await report.fill("Windows update fails at 90 percent with error 0x80070005.");
  await page.locator("#smart-begin").click();
  await finishDiagnosticQuestions(page);
  await expect(page.getByText("Windows Update needs a targeted check")).toBeVisible();
  await expect(page.getByText("Six troubleshooting steps (in order)")).toBeVisible();
  await expect(page.getByText(/Open Settings → Windows Update/)).toBeVisible();
  await expect(page.getByText(/0x80070005/).first()).toBeVisible();
});
test("typing a novel Bluetooth symptom asks three questions before cause",async ({page})=>{
  await page.locator('button[data-route="smart"]').click();
  await page.locator("#smart-report").fill("My Bluetooth headset keeps disconnecting every five minutes.");
  await page.locator("#smart-begin").click();
  await expect(page.getByText(/QUESTION 1 OF 3/)).toBeVisible();
  await page.locator('[data-answer-value="drop"]').click();
  await page.locator('[data-answer-value]').first().click();
  await page.locator('[data-answer-value]').first().click();
  await expect(page.getByText("Bluetooth connection instability")).toBeVisible();
});
test("unknown typed symptom gives honest limitation and accepts extra free text",async ({page})=>{
  await page.locator('button[data-route="smart"]').click();
  await page.locator("#smart-report").fill("My computer has an unusual problem: a blue rectangle emits a strange tone.");
  await page.locator("#smart-begin").click();
  await finishDiagnosticQuestions(page);
  await expect(page.getByText("Issue needs more investigation")).toBeVisible();
  await expect(page.getByText(/not matched a specific troubleshooting guide/i)).toBeVisible();
  await page.locator("#smart-more").fill("Actually I see a Windows blue screen stop code 0x0000007E.");
  await page.locator("#smart-refine").click();
  await finishDiagnosticQuestions(page);
  await expect(page.getByText("Windows stop error — investigate its exact code")).toBeVisible();
});
test("suggested starting point prefills issue and asks specific questions",async ({page})=>{
  await page.locator('button[data-route="smart"]').click();
  await page.locator('[data-starter="2"]').click();
  await expect(page.getByText("What made you think this file was suspicious?")).toBeVisible();
  await expect(page.getByText(/file I don't recognize/i)).toBeVisible();
});
test("scan evidence can open a case without requiring a key",async ({page})=>{
  await page.locator('button[data-route="scan"]').click();
  await page.locator("#scan-now").click();
  await expect(page.getByText("Storage is low").first()).toBeVisible();
  await page.locator("[data-investigate]").first().click();
  await expect(page.locator("#smart-report")).toHaveValue(/Storage/);
  await page.locator("#smart-begin").click();
  await expect(page.locator("#smart-restart")).toBeVisible();
});
test("alerts and file review controls are connected",async ({page})=>{
  await page.locator('button[data-route="alerts"]').click();
  await expect(page.locator("#alert-save")).toBeVisible();
  await page.locator("#alert-refresh").click();
  await page.locator("#file-inspect").click();
  await expect(page.getByText("example.txt").first()).toBeVisible();
  await page.locator("#file-recycle").click();
  await expect(page.getByText("No change was made.")).toBeVisible();
});
test("verification checklist must be completed before a case can be marked resolved",async ({page})=>{
  await page.locator('button[data-route="smart"]').click();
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
  await expect(page.locator('#smart-fixed')).toBeEnabled();
  await page.locator('#smart-fixed').click();
  await expect(page.getByText('Saved to your local casebook.')).toBeVisible();
});
test("review vault requires explicit action and supports restore",async ({page})=>{
  await page.locator('button[data-route="alerts"]').click();
  await expect(page.locator('#alert-save')).toBeVisible();
  await page.locator('#file-inspect').click();
  await page.locator('#file-hold').click();
  await expect(page.getByText('File held for review.')).toBeVisible();
  await expect(page.locator('.tag').filter({hasText:'HELD FILE'})).toBeVisible();
  await page.locator('[data-restore-id]').click();
  await expect(page.getByText('File restored.')).toBeVisible();
});
test("update log and casebook are navigable",async ({page})=>{
  await page.locator('button[data-route="updates"]').click();
  await expect(page.getByText("Version 0.6.0")).toBeVisible();
  await page.locator('button[data-route="cases"]').click();
  await page.locator("#newcase").click();
  await expect(page.locator("#smart-report")).toBeVisible();
});
for(const [problem,match] of [
 ["My computer is not detecting RAM after an upgrade.",/reseat the RAM/i],
 ["My computer is not detecting my internal SSD drive.",/format/i],
 ["My monitor says no signal but the computer is powered on.",/video cable/i],
 ["My desktop PC won't turn on and has no power.",/unplug/i]
]){
 test("hardware UI case: "+problem,async({page})=>{
  await page.locator('button[data-route="smart"]').click();
  await page.locator("#smart-report").fill(problem);
  await page.locator("#smart-begin").click();
  await expect(page.getByText("QUESTION 1 OF 3")).toBeVisible();
  await finishDiagnosticQuestions(page);
  await expect(page.getByText("Possible causes being compared")).toBeVisible();
  await expect(page.locator(".steps li").filter({hasText:match}).first()).toBeVisible();
  await expect(page.getByText("Six troubleshooting steps (in order)")).toBeVisible();
  const ordered=page.getByText("Six troubleshooting steps (in order)").locator("xpath=following-sibling::ol[1]/li");
  await expect(ordered).toHaveCount(6);
 });
}

test("technician can export ticket and re-export saved case",async({page})=>{
 await page.locator('button[data-route="smart"]').click();
 await page.locator("#smart-report").fill("My computer is not detecting RAM after an upgrade.");
 await page.locator("#smart-begin").click();
 for(let i=0;i<3;i++)await page.locator("[data-answer-value]").first().click();
 await expect(page.locator("#smart-download-ticket")).toBeVisible();
 await page.locator("#smart-tech-notes").fill("Verified DIMM seating in authorized test system.");
 const [download]=await Promise.all([page.waitForEvent("download"),page.locator("#smart-download-ticket").click()]);
 expect(download.suggestedFilename()).toContain(".txt");
 const exported=await require("node:fs/promises").readFile(await download.path(),"utf8");
 expect(exported).toContain("TROUBLESHOOTING ACTIONS - IN ORDER");
 expect(exported).toContain("Verified DIMM seating");
 expect(exported).toContain("POSSIBLE CAUSES");
 expect(exported).toContain("  6. ");
 await expect(page.getByText("Ticket file downloaded.")).toBeVisible();
 await page.locator("#smart-notfixed").click();
 await page.locator('button[data-route="cases"]').click();
 await expect(page.locator("[data-ticket-download]").first()).toBeVisible();
 const [saved]=await Promise.all([page.waitForEvent("download"),page.locator("[data-ticket-download]").first().click()]);
 expect(saved.suggestedFilename()).toContain(".txt");
});

for(const [typed,category] of [
 ["My PC beeps after I added new RAM","Memory / RAM not detected"],
 ["My laptop won't boot after upgrading RAM","Memory / RAM not detected"],
 ["My computer does not detect my new SSD","HDD / SSD not detected"],
 ["My hard drive is missing after reboot","HDD / SSD not detected"],
 ["My external monitor says no signal","Monitor shows no signal"],
 ["My PC will not turn on","Computer power / no startup"]
]){
 test("typed hardware ticket: "+typed,async({page})=>{
  await page.locator('button[data-route="smart"]').click();
  await page.locator("#smart-report").fill(typed);
  await page.locator("#smart-begin").click();
  await expect(page.getByText("QUESTION 1 OF 3")).toBeVisible();
  await expect(page.locator(".tag").filter({hasText:category}).first()).toBeVisible();
  for(let i=0;i<3;i++)await page.locator("[data-answer-value]").first().click();
  await expect(page.locator(".attempt-step")).toHaveCount(6);
  await expect(page.locator("#smart-download-ticket")).toBeVisible();
 });
}
test("monitor full demo records actual attempt and shows unresolved casebook details",async({page})=>{
 await page.locator('button[data-route="smart"]').click();
 await page.getByRole('button',{name:'Monitor says no signal'}).click();
 await expect(page.getByText("QUESTION 1 OF 3")).toBeVisible();
 await page.locator('[data-answer-value="yes"]').click();
 await page.locator('[data-answer-value="yes"]').click();
 await page.locator('[data-answer-value="yes"]').click();
 await expect(page.getByText(/A different known-good cable/i).first()).toBeVisible();
 await page.locator(".attempt-step").first().check();
 await page.locator("#smart-tech-notes").fill("Original HDMI cable failed; replacement cable restored picture.");
 await page.locator("#smart-notfixed").click();
 await page.locator('button[data-route="cases"]').click();
 await expect(page.getByText("Actions actually attempted")).toBeVisible();
 await expect(page.getByText("Original HDMI cable failed; replacement cable restored picture.")).toBeVisible();
 await expect(page.getByText(/Still open · needs further investigation/).first()).toBeVisible();
});
