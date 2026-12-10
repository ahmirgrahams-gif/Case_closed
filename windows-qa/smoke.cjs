"use strict";
/**
 * Exercise the real packaged Windows app, without a mocked native bridge.
 * Usage: node windows-qa/smoke.cjs "dist/win-unpacked/Case Closed AI.exe"
 * Requires Windows and @playwright/test. Uses the app's bundled Electron;
 * no Playwright browser installation, system changes or Defender scan needed.
 * Case observations are synthetic and use a disposable app profile.
 */
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const os=require("node:os");
const path=require("node:path");
const {execFile}=require("node:child_process");
const {promisify}=require("node:util");
const {_electron:electron,expect}=require("@playwright/test");
const packageInfo=require("../package.json");
const execFileAsync=promisify(execFile);
const executablePath=path.resolve(process.argv[2]||path.join("dist","win-unpacked","Case Closed AI.exe"));
const outputDir=path.resolve(process.env.CASE_CLOSED_SMOKE_OUTPUT||path.join("dist","windows-smoke"));
const summary={test:"Packaged Windows native smoke",version:packageInfo.version,startedAt:new Date().toISOString(),passed:false,phases:[]};
const pageErrors=[],processOutput=[],observedPages=new WeakSet();
let temporaryDir,userData,electronApp,mainPage;

function phase(message){
  summary.phases.push({at:new Date().toISOString(),message});
  process.stdout.write("[windows-smoke] "+message+"\n");
}
function isMainPage(page){
  try{return new URL(page.url()).pathname.endsWith("/index.html");}catch{return false;}
}
function captureWindow(page){
  if(observedPages.has(page))return;
  observedPages.add(page);
  page.on("pageerror",error=>pageErrors.push(error.message));
}
async function bounded(promise,timeoutMs,label){
  let timer;
  try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label+" timed out")),timeoutMs);})]);}
  finally{clearTimeout(timer);}
}
async function closeApp(){
  const current=electronApp;
  if(!current)return;
  electronApp=null;
  const child=current.process();
  const exited=child.exitCode!==null||child.signalCode!==null?Promise.resolve():new Promise(resolve=>child.once("exit",resolve));
  try{
    // Playwright's Electron close calls app.quit(), including before-quit hooks.
    await bounded(current.close(),15000,"Quitting the packaged app");
    await bounded(exited,5000,"Waiting for the packaged process to exit");
    assert.equal(child.exitCode,0,"The packaged app did not quit cleanly");
  }catch(error){
    if(child.exitCode===null&&child.signalCode===null){
      // Kill only the process tree launched by this test, never other apps.
      await execFileAsync("taskkill.exe",["/PID",String(child.pid),"/T","/F"],{windowsHide:true,timeout:5000}).catch(()=>child.kill("SIGKILL"));
      await bounded(exited,5000,"Stopping the smoke-test process").catch(()=>{});
      summary.forcedCleanup=true;
    }
    throw error;
  }
}
async function launchApp(){
  const env=Object.fromEntries(Object.entries(process.env).filter(([,value])=>typeof value==="string"));
  delete env.ELECTRON_RUN_AS_NODE;
  Object.assign(env,{
    CASE_CLOSED_SMOKE_TEST:"1",CASE_CLOSED_SMOKE_USER_DATA:userData,
    // Override any bundled hosted endpoint with a truthy value that trims empty.
    CASE_CLOSED_AI_URL:" "
  });
  electronApp=await electron.launch({executablePath,args:["--user-data-dir="+userData],
    cwd:path.dirname(executablePath),env,acceptDownloads:true,chromiumSandbox:true,timeout:60000,
    artifactsDir:path.join(temporaryDir,"playwright-artifacts")});
  electronApp.on("window",captureWindow);
  for(const page of electronApp.windows())captureWindow(page);
  for(const stream of [electronApp.process().stdout,electronApp.process().stderr])stream?.on("data",chunk=>{
    processOutput.push(String(chunk));
    while(processOutput.length>1&&processOutput.join("").length>150000)processOutput.shift();
  });
  await expect.poll(()=>electronApp.windows().some(isMainPage),{timeout:30000,message:"The packaged main window must load beyond the splash"}).toBe(true);
  mainPage=electronApp.windows().find(isMainPage);
  mainPage.setDefaultTimeout(25000);
  mainPage.setDefaultNavigationTimeout(30000);
  await mainPage.waitForFunction(()=>typeof window.caseClosedDevice?.capabilities==="function");
  await expect.poll(()=>electronApp.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(window=>
    /\/index\.html(?:[?#]|$)/.test(window.webContents.getURL())&&window.isVisible()
  )),{timeout:15000,message:"The main window must become visible after the original splash"}).toBe(true);
  const runtime=await electronApp.evaluate(({app})=>({packaged:app.isPackaged,platform:process.platform,
    arch:process.arch,electron:process.versions.electron,chromium:process.versions.chrome,
    version:app.getVersion(),execPath:process.execPath,userData:app.getPath("userData")}));
  assert.equal(runtime.packaged,true,"Run a packaged executable, not Electron source mode");
  assert.equal(runtime.platform,"win32");
  assert.equal(runtime.version,packageInfo.version,"The packaged version is stale");
  assert.equal(runtime.arch,process.arch,"The packaged app must use this runner's architecture");
  if(process.env.CASE_CLOSED_SMOKE_EXPECT_ARCH)assert.equal(runtime.arch,process.env.CASE_CLOSED_SMOKE_EXPECT_ARCH);
  assert.equal(path.normalize(await fs.realpath(runtime.execPath)).toLowerCase(),path.normalize(await fs.realpath(executablePath)).toLowerCase(),"The running app must be the requested installed executable");
  const actualProfile=path.normalize(await fs.realpath(runtime.userData)).toLowerCase();
  const expectedProfile=path.normalize(await fs.realpath(userData)).toLowerCase();
  assert.equal(actualProfile,expectedProfile,"The test must never use the ordinary app profile");
  await expect(mainPage.locator("body")).toHaveClass(/native-win/);
  if(await mainPage.locator("#tour-skip").isVisible())await mainPage.locator("#tour-skip").click();
  return runtime;
}
async function navigate(route){
  const button=mainPage.locator('button[data-route="'+route+'"]');
  if(!await button.isVisible())await mainPage.locator("#nav-more").click();
  await button.click();
  await expect(button).toHaveClass(/active/);
}
async function savedCases(){
  return mainPage.evaluate(()=>JSON.parse(localStorage.getItem("ccai-cases-v1")||"[]"));
}
async function expectDraftSaved(){
  await expect(mainPage.locator("#draft-status")).toHaveAttribute("data-state","saved");
  const draft=await mainPage.evaluate(()=>JSON.parse(localStorage.getItem("ccai-draft-v1")||"null"));
  assert.equal(draft?.schemaVersion,1,"A successful draft status must correspond to a persisted snapshot");
}
async function downloadTicket(button){
  const [download]=await Promise.all([mainPage.waitForEvent("download",{timeout:20000}),button.click()]);
  assert.equal(await download.failure(),null,"The ticket download failed");
  const filename=await download.path();
  assert.ok(filename,"The packaged app did not provide a downloaded ticket");
  return fs.readFile(filename,"utf8");
}
async function screenshot(name){
  await mainPage.screenshot({path:path.join(outputDir,name+".png"),fullPage:true});
}
async function readFirewallReference(){
  // Read independently from the app, preserving the enum's textual value before
  // JSON serialization. No firewall setting or security policy is changed.
  const command=[
    "$ErrorActionPreference = 'Stop'",
    "$profiles = @(Get-NetFirewallProfile -ErrorAction Stop | ForEach-Object {",
    "  $enabledText = if ($null -eq $_.Enabled) { '' } else { $_.Enabled.ToString() }",
    "  [PSCustomObject]@{ Name = [string]$_.Name; Enabled = $enabledText }",
    "})",
    "ConvertTo-Json -InputObject $profiles -Compress"
  ].join("\n");
  try{
    const {stdout}=await execFileAsync("powershell.exe",["-NoLogo","-NoProfile","-NonInteractive","-Command",command],
      {windowsHide:true,encoding:"utf8",timeout:20000,maxBuffer:262144});
    const parsed=JSON.parse(stdout.trim());
    const profiles=(Array.isArray(parsed)?parsed:[parsed]).filter(item=>item&&typeof item.Name==="string"&&item.Name.trim()).map(item=>{
      const rawEnabled=String(item.Enabled??"").trim(),value=rawEnabled.toLowerCase();
      return {name:item.Name,rawEnabled,enabled:["true","1"].includes(value)?true:["false","0"].includes(value)?false:null};
    });
    return profiles.length?{available:true,profiles}:{available:false,reason:"The independent query returned no named profiles."};
  }catch(error){return {available:false,reason:String(error.message||error).slice(0,600)};}
}

async function main(){
  if(process.platform!=="win32")throw new Error("This smoke test requires Windows and a packaged .exe. No Windows launch was performed.");
  assert.equal((await fs.stat(executablePath)).isFile(),true,"Packaged executable missing");
  await fs.mkdir(outputDir,{recursive:true});
  temporaryDir=await fs.mkdtemp(path.join(os.tmpdir(),"case-closed-windows-smoke-"));
  userData=path.join(temporaryDir,"user-data");
  await fs.mkdir(userData);
  await fs.writeFile(path.join(userData,"preferences.json"),JSON.stringify({background:false,notifications:false,autoStart:false}));
  summary.osRelease=os.release();summary.runnerArchitecture=process.arch;
  phase("Launching the real packaged Windows app with an isolated profile");
  const runtime=await launchApp();
  summary.runtime={...runtime,userData:"Temporary isolated profile (removed after test)"};
  phase("Windows "+summary.osRelease+" · app "+runtime.arch+" · Electron "+runtime.electron+" · Case Closed AI "+runtime.version);
  const capabilities=await mainPage.evaluate(()=>window.caseClosedDevice.capabilities());
  assert.equal(capabilities.native,true);assert.equal(capabilities.platform,"win32");
  assert.equal(capabilities.version,packageInfo.version);assert.equal(capabilities.readOnlyHealthChecks,true);
  assert.equal(capabilities.windowsSecurity,true);assert.equal(capabilities.defenderQuickScan,true);
  summary.capabilities=capabilities;
  const settings=await mainPage.evaluate(()=>window.caseClosedDevice.monitorStatus());
  assert.equal(settings.background,false);assert.equal(settings.notifications,false);assert.equal(settings.autoStart,false);
  assert.equal(settings.monitor?.enabled,false,"No background monitoring belongs in the test profile");
  summary.smokePreferences={background:false,notifications:false,autoStart:false};
  assert.deepEqual(await savedCases(),[],"The disposable profile must begin empty");
  await screenshot("home");

  phase("Reading native Windows observations with external connectivity disabled");
  const scan=await bounded(mainPage.evaluate(()=>window.caseClosedDevice.scan({internet:false})),30000,"Read-only Windows scan");
  assert.equal(scan.platform,"win32");assert.equal(scan.evidenceType,"Native OS observations");
  assert.ok(Array.isArray(scan.checks)&&scan.checks.length>=5);
  assert.ok(scan.checks.every(check=>typeof check.title==="string"&&check.title&&typeof check.source==="string"&&check.source&&["ok","attention","unknown"].includes(check.status)),"Every observation must identify its source and status");
  for(const [id,source] of [["memory","OS memory"],["cpu","OS CPU counters"]]){
    const check=scan.checks.find(item=>item.id===id);
    assert.ok(check&&check.source===source&&typeof check.evidence==="string"&&check.evidence.length,"Missing real "+id+" observation");
  }
  assert.equal(scan.checks.find(check=>check.id==="network")?.source,"Not tested","External DNS/HTTPS must stay disabled");
  // Security-provider availability varies on hosted Windows runners. Require
  // honest source/status reporting, without declaring Defender or the PC healthy.
  for(const [id,source] of [["defender","Get-MpComputerStatus"],["firewall","Get-NetFirewallProfile"]]){
    const check=scan.checks.find(item=>item.id===id);
    assert.ok(check&&check.source===source&&["ok","attention","unknown"].includes(check.status),"Missing Windows security status boundary");
  }
  summary.nativeScan=scan;
  summary.availableWindowsMeasurements={
    storageVolumes:scan.checks.filter(check=>/^disk-\d+$/.test(check.id)&&check.evidence).length,
    defenderStatus:scan.checks.find(check=>check.id==="defender").status,
    firewallStatus:scan.checks.find(check=>check.id==="firewall").status
  };
  assert.ok(Array.isArray(scan.limitations)&&scan.limitations.length,"Native scan limitations must remain explicit");
  const reference=await readFirewallReference();
  summary.firewallReference=reference;
  if(reference.available){
    const firewall=scan.checks.find(check=>check.id==="firewall");
    const expectedStatus=reference.profiles.some(profile=>profile.enabled===false)?"attention":reference.profiles.some(profile=>profile.enabled===null)?"unknown":"ok";
    assert.equal(firewall.status,expectedStatus,"App firewall status disagrees with the independently read Windows profiles");
    for(const profile of reference.profiles){
      const expectedEvidence=profile.name+": "+(profile.enabled===true?"on":profile.enabled===false?"off":"unknown");
      assert.ok(String(firewall.evidence||"").includes(expectedEvidence),"App firewall evidence disagrees with Windows: "+expectedEvidence);
    }
    summary.firewallReference.matchesApp=true;
  }else phase("Independent firewall reference unavailable; no parity or health claim made");
  await navigate("scan");
  await expect(mainPage.locator("#remotecheck")).not.toBeChecked();
  await expect(mainPage.locator("#defender-request")).toBeVisible();
  await mainPage.locator("#scan-now").click();
  await expect(mainPage.locator("#scan-again")).toBeVisible();
  await expect(mainPage.getByText("Memory",{exact:true}).first()).toBeVisible();
  await expect(mainPage.getByText("Internet test skipped.",{exact:true}).first()).toBeVisible();
  await screenshot("native-scan");

  phase("Recording a synthetic monitor draft through the packaged guide");
  const specimen={symptom:"Monitor says no signal",
    theory:"Synthetic Windows acceptance observation: replacing only the display cable restored the image.",
    plan:"Synthetic Windows acceptance plan: replace the original cable and keep the same monitor input.",
    result:"Synthetic Windows acceptance result: the original cable showed no picture; the replacement displayed the desktop on the same input.",
    retest:"Synthetic Windows acceptance retest: the same monitor displayed the desktop after two restarts.",
    notes:"Automated packaged-app acceptance example. No physical cable repair was performed; these synthetic observations test recording and persistence."};
  await navigate("smart");
  await mainPage.locator("#smart-report").fill(specimen.symptom);
  await mainPage.locator("#smart-begin").click();
  for(const value of ["yes","yes","cable"])await mainPage.locator('[data-answer-value="'+value+'"]').click();
  await expect(mainPage.locator(".investigation-record [data-workflow-stage]")).toHaveCount(6);
  await expect(mainPage.locator(".attempt-step")).toHaveCount(6);
  await expect(mainPage.locator("#smart-fixed")).toBeDisabled();
  await mainPage.locator("#smart-theory-result").fill(specimen.theory);
  await mainPage.locator('[data-attempt-index="0"]').check();
  await mainPage.locator('[data-action-result="0"]').fill(specimen.result);
  await mainPage.locator("#smart-tech-notes").fill(specimen.notes);
  await expectDraftSaved();
  assert.deepEqual(await savedCases(),[],"Autosaving a draft must not mark it as a saved case");

  phase("Quitting and recovering the unfinished draft through Home");
  await closeApp();
  await launchApp();
  await expect(mainPage.locator("#draft-resume")).toBeVisible();
  await mainPage.locator("#draft-resume").click();
  await expect(mainPage.locator("#smart-theory-result")).toHaveValue(specimen.theory);
  await expect(mainPage.locator('[data-attempt-index="0"]')).toBeChecked();
  await expect(mainPage.locator('[data-action-result="0"]')).toHaveValue(specimen.result);
  await expect(mainPage.locator("#smart-tech-notes")).toHaveValue(specimen.notes);
  await expect(mainPage.locator("#smart-plan-notes")).toHaveValue("");
  await expect(mainPage.locator("#smart-verification-notes")).toHaveValue("");
  await expect(mainPage.locator("#smart-fixed")).toBeDisabled();
  await screenshot("recovered-draft");
  summary.draftRecoveredAfterRestart=true;
  const openReason="Synthetic Windows acceptance handoff: repeat the original monitor task after restarting before claiming resolution.";
  await mainPage.locator("#smart-open-reason").fill(openReason);
  await mainPage.locator("#smart-notfixed").click();
  await expect(mainPage.getByText("Saved to your local casebook.",{exact:true})).toBeVisible();
  const openSaved=await savedCases();
  assert.equal(openSaved.length,1);assert.equal(openSaved[0].resolved,false);
  assert.equal(openSaved[0].report,specimen.symptom);assert.equal(openSaved[0].openReason,openReason);
  assert.equal(openSaved[0].actionResults["0"],specimen.result);
  assert.equal(openSaved[0].theoryTestResult,specimen.theory);
  assert.equal(await mainPage.evaluate(()=>localStorage.getItem("ccai-draft-v1")),null,"An explicit successful save must clear its draft");
  const openTicket=await downloadTicket(mainPage.locator("#smart-download-ticket"));
  assert.ok(openTicket.includes(openReason)&&openTicket.includes(specimen.result),"The open ticket lost its handoff details");

  phase("Restarting and continuing the saved open case without replacing its history");
  await closeApp();
  await launchApp();
  assert.deepEqual(await savedCases(),openSaved,"The open case changed after a full restart");
  await navigate("cases");
  const openCard=mainPage.locator(".saved-case");
  await expect(openCard).toHaveCount(1);
  await expect(openCard).toContainText(openReason);
  const continueButton=openCard.locator("[data-case-continue]");
  await expect(continueButton).toHaveAttribute("data-case-continue",String(openSaved[0].id));
  await continueButton.click();
  await expect(mainPage.locator("#smart-theory-result")).toHaveValue(specimen.theory);
  await expect(mainPage.locator('[data-action-result="0"]')).toHaveValue(specimen.result);
  await expect(mainPage.locator("#smart-open-reason")).toHaveValue(openReason);
  await expect(mainPage.locator("#smart-fixed")).toBeDisabled();
  await mainPage.locator("#smart-plan-notes").fill(specimen.plan);
  const verificationCount=await mainPage.locator(".verify-step").count();
  assert.ok(verificationCount>0);
  for(let index=0;index<verificationCount;index++)await mainPage.locator(".verify-step").nth(index).check();
  await expect(mainPage.locator("#smart-fixed")).toBeDisabled();
  await mainPage.locator("#smart-verification-notes").fill(specimen.retest);
  await mainPage.locator("#smart-tech-notes").fill(specimen.notes);
  await expectDraftSaved();
  assert.deepEqual(await savedCases(),openSaved,"Continuing a case must preserve its saved snapshot until explicit save");
  await expect(mainPage.locator("#smart-fixed")).toBeEnabled();
  await mainPage.locator("#smart-fixed").click();
  await expect(mainPage.getByText("Saved to your local casebook.",{exact:true})).toBeVisible();
  await expect(mainPage.locator("#smart-tech-notes")).not.toBeEditable();
  const saved=await savedCases();
  assert.equal(saved.length,1);assert.equal(saved[0].report,specimen.symptom);assert.equal(saved[0].resolved,true);
  assert.equal(saved[0].id,openSaved[0].id,"Continuation must update the original case rather than create a duplicate");
  assert.equal(saved[0].created,openSaved[0].created,"Continuation must preserve the case creation time");
  assert.deepEqual(saved[0].answers,openSaved[0].answers,"Continuation changed the recorded diagnostic answers");
  assert.equal(saved[0].openReason,openReason,"Resolving a continued case must retain its previous open handoff as history");
  assert.equal(saved[0].likelyCause,"Original display cable or cable connection");
  assert.deepEqual(saved[0].attemptedSteps,[0]);assert.equal(saved[0].actionResults["0"],specimen.result);
  assert.equal(saved[0].theoryTestResult,specimen.theory);assert.equal(saved[0].planNotes,specimen.plan);
  assert.equal(saved[0].verificationNotes,specimen.retest);assert.equal(saved[0].notes,specimen.notes);
  assert.deepEqual(saved[0].verificationChecks,Array.from({length:verificationCount},(_,index)=>index));
  assert.deepEqual(saved[0].stages.map(stage=>stage.id),["identify","theory","test","plan","verify","document"]);
  assert.ok(saved[0].answers.some(answer=>answer.answer==="A different cable restored the picture"));
  assert.equal(await mainPage.evaluate(()=>localStorage.getItem("ccai-draft-v1")),null);
  const originalTicket=await downloadTicket(mainPage.locator("#smart-download-ticket"));
  for(const value of Object.values(specimen))assert.ok(originalTicket.includes(value),"Export lost synthetic case data");
  assert.ok(originalTicket.includes(openReason),"The resolved export lost the previous open handoff");
  summary.savedCase=saved[0];
  summary.openCaseContinuedAndResolved=true;

  phase("Quitting, relaunching and checking exact saved-case and export persistence");
  await closeApp();
  await launchApp();
  assert.deepEqual(await savedCases(),saved,"The saved case changed after a full app restart");
  await navigate("cases");
  const card=mainPage.locator(".saved-case");
  await expect(card).toHaveCount(1);
  await expect(card.locator("[data-case-continue]")).toHaveCount(0);
  for(const value of [specimen.symptom,specimen.result,specimen.retest,specimen.notes,openReason])await expect(card).toContainText(value);
  const restoredTicket=await downloadTicket(card.locator("[data-ticket-download]"));
  assert.equal(restoredTicket,originalTicket,"The exported case changed after a full app restart");
  assert.deepEqual(pageErrors,[],"The packaged renderer raised JavaScript errors");
  await screenshot("saved-case-after-restart");
  await fs.writeFile(path.join(outputDir,"synthetic-case-ticket.txt"),restoredTicket,"utf8");
  summary.restartedWithExactCaseAndExport=true;
  summary.passed=true;
  phase("PASS: packaged Windows launch, native scan, draft recovery, open-case continuation and exact restarted export");
}

(async()=>{
  let failure;
  try{await main();}
  catch(error){
    failure=error;summary.error=error.stack||String(error);
    if(mainPage&&!mainPage.isClosed())await mainPage.screenshot({path:path.join(outputDir,"failure.png"),fullPage:true,timeout:10000}).catch(()=>{});
  }finally{
    try{await closeApp();}catch(error){if(!failure){failure=error;summary.passed=false;summary.error=error.stack||String(error);}}
    if(temporaryDir){
      try{await fs.rm(temporaryDir,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
      catch(error){summary.cleanupError=error.message;if(!failure){failure=error;summary.passed=false;summary.error=error.stack||String(error);}}
    }
    summary.finishedAt=new Date().toISOString();summary.rendererErrors=pageErrors;
    await fs.mkdir(outputDir,{recursive:true});
    await fs.writeFile(path.join(outputDir,"result.json"),JSON.stringify(summary,null,2)+"\n","utf8");
    await fs.writeFile(path.join(outputDir,"electron-output.log"),processOutput.join(""),"utf8");
  }
  if(failure){process.stderr.write("[windows-smoke] FAIL: "+(failure.stack||failure)+"\n");process.exitCode=1;}
})().catch(error=>{process.stderr.write("[windows-smoke] Cleanup failed: "+(error.stack||error)+"\n");process.exitCode=1;});
