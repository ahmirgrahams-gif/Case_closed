"use strict";
/**
 * Smoke-test the real packaged macOS app (no mocked preload/native bridge).
 * Usage: node scripts/mac-smoke.cjs "dist/mac-universal/Case Closed AI.app/Contents/MacOS/Case Closed AI"
 * Requires macOS. Playwright drives the app's bundled Electron; no browser install is needed.
 * All case data below is synthetic and stored in a fresh, disposable profile.
 */
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const fsConstants=require("node:fs").constants;
const os=require("node:os");
const path=require("node:path");
const {execFileSync}=require("node:child_process");
const {_electron:electron,expect}=require("@playwright/test");
const packageInfo=require("../package.json");

const requestedExecutable=process.argv[2]||path.join("dist","mac-universal","Case Closed AI.app","Contents","MacOS","Case Closed AI");
const executablePath=path.resolve(requestedExecutable);
const outputDir=path.resolve(process.env.CASE_CLOSED_SMOKE_OUTPUT||path.join("dist","mac-smoke"));
const pageErrors=[];
const processOutput=[];
const summary={test:"Packaged macOS native smoke",version:packageInfo.version,startedAt:new Date().toISOString(),passed:false};
let temporaryDir,userData,electronApp,mainPage;

function phase(message){process.stdout.write("[mac-smoke] "+message+"\n");}
function isMainPage(page){
  try{return new URL(page.url()).pathname.endsWith("/index.html");}catch{return false;}
}
function captureWindow(page){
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
  try{await bounded(current.close(),15000,"Closing the packaged app");}
  catch(error){
    // Target only the process launched by this script, never other Electron apps.
    if(child.exitCode===null&&child.signalCode===null){
      const exited=new Promise(resolve=>child.once("exit",resolve));
      child.kill("SIGKILL");
      await bounded(exited,5000,"Stopping the smoke-test process").catch(()=>{});
    }
    throw error;
  }
}
async function launchApp(){
  const env=Object.fromEntries(Object.entries(process.env).filter(([,value])=>typeof value==="string"));
  delete env.ELECTRON_RUN_AS_NODE;
  Object.assign(env,{
    CASE_CLOSED_SMOKE_TEST:"1",
    CASE_CLOSED_SMOKE_USER_DATA:userData,
    // A truthy blank override trims to no configured endpoint. Optional service
    // health checks therefore cannot use a publisher URL bundled into the app.
    CASE_CLOSED_AI_URL:" "
  });
  electronApp=await electron.launch({
    executablePath,
    args:["--user-data-dir="+userData],
    cwd:path.dirname(executablePath),env,acceptDownloads:true,
    chromiumSandbox:true,timeout:60000,
    artifactsDir:path.join(temporaryDir,"playwright-artifacts")
  });
  electronApp.on("window",captureWindow);
  for(const page of electronApp.windows())captureWindow(page);
  const child=electronApp.process();
  for(const stream of [child.stdout,child.stderr])stream?.on("data",chunk=>{
    processOutput.push(String(chunk));
    if(processOutput.join("").length>150000)processOutput.shift();
  });
  await expect.poll(()=>electronApp.windows().some(isMainPage),{timeout:30000,message:"The packaged app must load index.html, not just its splash window"}).toBe(true);
  mainPage=electronApp.windows().find(isMainPage);
  assert.ok(mainPage,"Main investigation window is missing");
  mainPage.setDefaultTimeout(20000);
  mainPage.setDefaultNavigationTimeout(30000);
  await mainPage.waitForFunction(()=>typeof window.caseClosedDevice?.capabilities==="function");
  await expect.poll(()=>electronApp.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(window=>
    /\/index\.html(?:[?#]|$)/.test(window.webContents.getURL())&&window.isVisible()
  )),{timeout:15000,message:"The main app must become visible after the splash"}).toBe(true);
  const runtime=await electronApp.evaluate(({app})=>({
    packaged:app.isPackaged,platform:process.platform,arch:process.arch,
    electron:process.versions.electron,chromium:process.versions.chrome,
    version:app.getVersion(),userData:app.getPath("userData")
  }));
  assert.equal(runtime.packaged,true,"This test must run the packaged app, not Electron source mode");
  assert.equal(runtime.platform,"darwin");
  assert.equal(runtime.version,packageInfo.version,"The packaged version is stale");
  assert.ok(["arm64","x64"].includes(runtime.arch));
  assert.equal(runtime.arch,process.arch,"The app must run natively for this runner's Node architecture");
  if(process.env.CASE_CLOSED_SMOKE_EXPECT_ARCH)assert.equal(runtime.arch,process.env.CASE_CLOSED_SMOKE_EXPECT_ARCH,"The CI job must exercise its designated Mac architecture");
  assert.equal(await fs.realpath(runtime.userData),await fs.realpath(userData),"The smoke test must never use the ordinary user profile");
  if(await mainPage.locator("#tour-skip").isVisible())await mainPage.locator("#tour-skip").click();
  return runtime;
}
async function downloadTicket(page,button){
  const [download]=await Promise.all([page.waitForEvent("download",{timeout:20000}),button.click()]);
  const failure=await download.failure();
  assert.equal(failure,null,"Ticket download failed: "+failure);
  const filename=await download.path();
  assert.ok(filename,"Electron did not provide the downloaded ticket");
  return fs.readFile(filename,"utf8");
}
async function readSavedCases(page){
  return page.evaluate(()=>JSON.parse(localStorage.getItem("ccai-cases-v1")||"[]"));
}
async function navigate(page,route){
  const button=page.locator('button[data-route="'+route+'"]');
  if(!await button.isVisible())await page.locator("#nav-more").click();
  await button.click();
  await expect(button).toHaveClass(/active/);
}
async function expectPresentationStage(page,id){
  await expect(page.locator('[data-demo-stage="'+id+'"]').first()).toHaveAttribute("aria-current","step");
  await expect(page.locator('.investigation-record [data-workflow-stage]:visible')).toHaveCount(1);
  await expect(page.locator('.investigation-record [data-workflow-stage="'+id+'"]')).toBeVisible();
}
async function captureStartupPreview(architecture){
  try{
    const opened=electronApp.waitForEvent("window",{timeout:10000});
    const [preview]=await Promise.all([opened,electronApp.evaluate(({app,BrowserWindow})=>{
      // Render the exact packaged splash asset in a temporary window so the
      // automatic startup timeout cannot race a useful visual-review image.
      const window=new BrowserWindow({width:690,height:445,frame:false,show:true,resizable:false,
        backgroundColor:"#191d24",webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
      globalThis.__caseClosedSmokeSplash=window;
      window.loadFile(app.getAppPath()+"/desktop/splash.html");
    })]);
    await preview.waitForURL(/\/desktop\/splash\.html$/,{timeout:10000});
    await preview.emulateMedia({reducedMotion:"reduce"});
    await preview.waitForFunction(()=>[...document.images].every(image=>image.complete&&image.naturalWidth>0),null,{timeout:10000});
    await preview.screenshot({path:path.join(outputDir,"startup-"+architecture+".png")});
    summary.startupPreviewSaved=true;
  }catch(error){summary.startupPreviewWarning=error.message||String(error);}
  finally{
    await electronApp.evaluate(()=>{
      globalThis.__caseClosedSmokeSplash?.destroy();
      delete globalThis.__caseClosedSmokeSplash;
    }).catch(()=>{});
  }
}

async function main(){
  if(process.platform!=="darwin")throw new Error("This smoke test requires macOS and a packaged .app executable. No macOS launch was performed.");
  await fs.access(executablePath,fsConstants.X_OK);
  await fs.mkdir(outputDir,{recursive:true});
  temporaryDir=await fs.mkdtemp(path.join(os.tmpdir(),"case-closed-mac-smoke-"));
  userData=path.join(temporaryDir,"user-data");
  await fs.mkdir(userData,{mode:0o700});
  await fs.writeFile(path.join(userData,"preferences.json"),JSON.stringify({background:false,notifications:false,autoStart:false}),{mode:0o600});
  const architectures=execFileSync("/usr/bin/lipo",["-archs",executablePath],{encoding:"utf8"}).trim().split(/\s+/);
  assert.ok(architectures.includes("x86_64")&&architectures.includes("arm64"),"Expected a universal Intel and Apple silicon executable");
  summary.binaryArchitectures=architectures;
  summary.macOSVersion=execFileSync("/usr/bin/sw_vers",["-productVersion"],{encoding:"utf8"}).trim();
  summary.osRelease=os.release();
  summary.runnerArchitecture=process.arch;

  phase("Launching the real packaged app with an isolated profile");
  const runtime=await launchApp();
  summary.runtime={...runtime,userData:"Temporary isolated profile (removed after test)"};
  phase("macOS "+summary.macOSVersion+" · app "+runtime.arch+" · Electron "+runtime.electron+" · Case Closed AI "+runtime.version);
  const capabilities=await mainPage.evaluate(()=>window.caseClosedDevice.capabilities());
  assert.equal(capabilities.native,true);
  assert.equal(capabilities.platform,"darwin");
  assert.equal(capabilities.readOnlyHealthChecks,true);
  assert.equal(capabilities.defenderQuickScan,false);
  assert.equal(capabilities.defenderHistory,false);
  assert.equal(capabilities.windowsSecurity,false);
  summary.capabilities=capabilities;
  const settings=await mainPage.evaluate(()=>window.caseClosedDevice.monitorStatus());
  assert.equal(settings.background,false,"Background monitoring must be disabled in the test profile");
  assert.equal(settings.notifications,false);
  assert.equal(settings.autoStart,false);
  assert.equal(settings.monitor?.enabled,false);
  summary.smokePreferences={background:settings.background,notifications:settings.notifications,autoStart:settings.autoStart};
  await expect(mainPage.locator("#nav-more")).toHaveAttribute("aria-expanded","false");
  await expect(mainPage.locator("#nav-tools")).toBeHidden();
  await expect(mainPage.locator("#start-demo")).toBeVisible();
  await mainPage.screenshot({path:path.join(outputDir,"home-"+runtime.arch+".png"),fullPage:true});

  phase("Checking real macOS read-only diagnostics with external connectivity disabled");
  const scan=await mainPage.evaluate(()=>window.caseClosedDevice.scan({internet:false}));
  assert.equal(scan.platform,"darwin");
  assert.equal(scan.evidenceType,"Native OS observations");
  assert.ok(Array.isArray(scan.checks)&&scan.checks.length>=4);
  const memory=scan.checks.find(check=>check.id==="memory");
  assert.ok(memory&&memory.source==="OS memory snapshot"&&memory.evidence,"Real memory observations are missing");
  assert.ok(scan.checks.some(check=>check.id==="cpu"),"CPU observation missing");
  assert.ok(scan.checks.some(check=>/^disk-\d+$/.test(check.id)&&check.evidence),"Real storage observation missing");
  assert.equal(scan.checks.find(check=>check.id==="network")?.source,"Not tested","External DNS/HTTPS must stay disabled");
  assert.ok(scan.checks.every(check=>check.id!=="defender"&&!/^Get-(?:Mp|NetFirewall)/.test(check.source||"")),"Mac scan exposed Windows-only security readings");
  summary.nativeScan=scan;

  await navigate(mainPage,"scan");
  await expect(mainPage.locator("#defender-request")).toHaveCount(0);
  await expect(mainPage.locator("#remotecheck")).not.toBeChecked();
  await mainPage.locator("#scan-now").click();
  await expect(mainPage.locator("#scan-again")).toBeVisible();
  await expect(mainPage.getByText("Memory snapshot",{exact:true}).first()).toBeVisible();
  await expect(mainPage.locator("#defender-request")).toHaveCount(0);
  await navigate(mainPage,"alerts");
  await expect(mainPage.locator("#alert-save")).toBeVisible();
  await expect(mainPage.locator("#alert-save")).toBeEnabled();
  await expect(mainPage.getByRole("heading",{name:"Microsoft Defender detection history",exact:true})).toHaveCount(0);
  await expect(mainPage.getByRole("heading",{name:"macOS security limits",exact:true})).toBeVisible();

  phase("Completing the six-stage presentation with synthetic observations through the real packaged UI");
  const specimen={
    symptom:"Monitor says no signal",
    theory:"Synthetic smoke observation: changing only the cable restored the picture.",
    plan:"Synthetic smoke plan: replace the original cable and retain the working input.",
    result:"Synthetic smoke observation: original cable had no picture; replacement cable displayed the desktop on the same input.",
    retest:"Synthetic smoke retest: the original monitor displayed the desktop after two restarts.",
    notes:"Automated packaged-app acceptance case only. No physical cable repair was performed; these observations test recording and persistence."
  };
  await navigate(mainPage,"home");
  await mainPage.locator("#start-demo").click();
  await expect(mainPage.locator("body")).toHaveClass(/presentation-mode/);
  await expect(mainPage.locator("#nav-tools")).toBeHidden();
  await expect(mainPage.locator("#smart-report")).toHaveValue(specimen.symptom);
  assert.deepEqual(await readSavedCases(mainPage),[],"Starting presentation mode must not create a pre-completed case");
  await expect(mainPage.locator("[data-answer-value]")).toHaveCount(0);
  await mainPage.locator("#smart-begin").click();
  for(const value of ["yes","yes","cable"])await mainPage.locator('[data-answer-value="'+value+'"]').click();
  await expect(mainPage.locator(".investigation-record [data-workflow-stage]")).toHaveCount(6);
  await expect(mainPage.locator(".attempt-step")).toHaveCount(6);
  await expectPresentationStage(mainPage,"theory");
  await expect(mainPage.getByRole("heading",{name:"Original display cable or cable connection",exact:true})).toBeVisible();
  await expect(mainPage.locator(".demo-fact")).toContainText("Power and video signal are separate");
  await mainPage.screenshot({path:path.join(outputDir,"presentation-"+runtime.arch+".png"),fullPage:true});
  await expect(mainPage.locator("#smart-fixed")).toBeDisabled();
  await mainPage.locator("#demo-next").click();
  await expectPresentationStage(mainPage,"test");
  await expect(mainPage.locator(".demo-fact")).toContainText("Change one variable at a time");
  await expect(mainPage.locator("#smart-theory-result")).toHaveValue("");
  await mainPage.locator("#smart-theory-result").fill(specimen.theory);
  await mainPage.locator("#demo-next").click();
  await expectPresentationStage(mainPage,"plan");
  await expect(mainPage.locator(".attempt-step:visible")).toHaveCount(1);
  await expect(mainPage.locator("#demo-extra-checks")).not.toHaveAttribute("open","");
  await expect(mainPage.locator("#smart-plan-notes")).toHaveValue("");
  await mainPage.locator("#smart-plan-notes").fill(specimen.plan);
  await mainPage.locator('[data-attempt-index="0"]').check();
  await mainPage.locator('[data-action-result="0"]').fill(specimen.result);
  await expect(mainPage.locator("#draft-status")).toHaveAttribute("data-state","saved");
  assert.deepEqual(await readSavedCases(mainPage),[],"A recovered draft must not masquerade as a saved case");
  phase("Quitting with an unfinished case, then recovering its actual observations");
  await closeApp();
  await launchApp();
  await expect(mainPage.locator("#draft-resume")).toBeVisible();
  await mainPage.locator("#draft-resume").click();
  await expect(mainPage.locator("body")).toHaveClass(/presentation-mode/);
  await expectPresentationStage(mainPage,"plan");
  await expect(mainPage.locator("#smart-theory-result")).toHaveValue(specimen.theory);
  await expect(mainPage.locator("#smart-plan-notes")).toHaveValue(specimen.plan);
  await expect(mainPage.locator('[data-attempt-index="0"]')).toBeChecked();
  await expect(mainPage.locator('[data-action-result="0"]')).toHaveValue(specimen.result);
  await expect(mainPage.locator("#smart-verification-notes")).toHaveValue("");
  await expect(mainPage.locator("#smart-fixed")).toBeDisabled();
  assert.deepEqual(await readSavedCases(mainPage),[],"Draft recovery created an archived case prematurely");
  summary.draftRecoveredAfterQuit=true;
  await mainPage.locator("#demo-next").click();
  await expectPresentationStage(mainPage,"verify");
  await expect(mainPage.locator(".demo-fact")).toContainText("Verification repeats the original task");
  const verifyCount=await mainPage.locator(".verify-step").count();
  assert.ok(verifyCount>0);
  for(let index=0;index<verifyCount;index++)await mainPage.locator(".verify-step").nth(index).check();
  await expect(mainPage.locator("#smart-fixed")).toBeDisabled();
  await expect(mainPage.locator("#smart-verification-notes")).toHaveValue("");
  await mainPage.locator("#smart-verification-notes").fill(specimen.retest);
  await mainPage.locator("#demo-next").click();
  await expectPresentationStage(mainPage,"document");
  await mainPage.locator("#smart-tech-notes").fill(specimen.notes);
  await expect(mainPage.locator("#smart-fixed")).toBeEnabled();
  await mainPage.locator("#smart-fixed").click();
  await expect(mainPage.getByText("Saved to your local casebook.",{exact:true})).toBeVisible();
  await expect(mainPage.locator("#smart-tech-notes")).toHaveCount(0);
  const saved=await readSavedCases(mainPage);
  assert.equal(saved.length,1,"The fresh profile should contain only the synthetic smoke case");
  assert.equal(saved[0].report,specimen.symptom);
  assert.equal(saved[0].resolved,true);
  assert.equal(saved[0].likelyCause,"Original display cable or cable connection");
  assert.deepEqual(saved[0].attemptedSteps,[0]);
  assert.equal(saved[0].actionResults["0"],specimen.result);
  assert.equal(saved[0].theoryTestResult,specimen.theory);
  assert.equal(saved[0].planNotes,specimen.plan);
  assert.equal(saved[0].verificationNotes,specimen.retest);
  assert.equal(saved[0].notes,specimen.notes);
  assert.deepEqual(saved[0].verificationChecks,Array.from({length:verifyCount},(_,index)=>index));
  assert.deepEqual(saved[0].stages.map(stage=>stage.id),["identify","theory","test","plan","verify","document"]);
  assert.ok(saved[0].answers.some(answer=>answer.answer==="A different cable restored the picture"));
  await mainPage.locator("#demo-view-case").click();
  const presentationCard=mainPage.locator(".saved-case");
  await expect(presentationCard).toHaveCount(1);
  await expect(presentationCard).toContainText(specimen.symptom);
  await expect(presentationCard).toContainText(specimen.result);
  await expect(presentationCard).toContainText(specimen.retest);
  await expect(presentationCard.locator(".status")).toContainText("USER VERIFIED");
  await mainPage.screenshot({path:path.join(outputDir,"presentation-saved-"+runtime.arch+".png"),fullPage:true});
  const initialTicket=await downloadTicket(mainPage,mainPage.locator("#demo-download-ticket"));
  for(const value of Object.values(specimen))assert.ok(initialTicket.includes(value),"Ticket lost recorded text: "+value);
  summary.savedCase=saved[0];
  summary.presentation={stages:["identify","theory","test","plan","verify","document"],saved:true,observations:"Synthetic acceptance-test data, not a physical hardware repair"};
  await mainPage.locator("#demo-exit").click();
  await expect(mainPage.locator("body")).not.toHaveClass(/presentation-mode/);
  await expect(mainPage.locator(".saved-case")).toContainText(specimen.notes);
  assert.deepEqual(await readSavedCases(mainPage),saved,"Exiting presentation mode changed the saved case");

  phase("Restarting the packaged app and checking the saved case and exported ticket");
  await closeApp();
  await launchApp();
  assert.deepEqual(await readSavedCases(mainPage),saved,"Saved case changed after an actual app restart");
  await navigate(mainPage,"cases");
  const card=mainPage.locator(".saved-case").first();
  await expect(card).toContainText(specimen.symptom);
  await expect(card).toContainText(specimen.result);
  await expect(card).toContainText(specimen.retest);
  const restoredTicket=await downloadTicket(mainPage,card.locator("[data-ticket-download]"));
  assert.equal(restoredTicket,initialTicket,"Saved-ticket export changed after restart");
  assert.deepEqual(pageErrors,[],"The packaged renderer raised a JavaScript error");
  await mainPage.screenshot({path:path.join(outputDir,"main-"+runtime.arch+".png"),fullPage:true});
  await fs.writeFile(path.join(outputDir,"synthetic-case-ticket.txt"),restoredTicket,"utf8");
  await captureStartupPreview(runtime.arch);
  summary.passed=true;
  phase("PASS: packaged launch, macOS native scan, draft recovery, presentation workflow, case save/restart and exact ticket export");
}

(async()=>{
  let failure;
  try{await main();}
  catch(error){
    failure=error;
    summary.error=error.stack||String(error);
    if(mainPage&&!mainPage.isClosed())await mainPage.screenshot({path:path.join(outputDir,"failure.png"),fullPage:true,timeout:10000}).catch(()=>{});
  }finally{
    try{await closeApp();}catch(error){if(!failure){failure=error;summary.passed=false;summary.error=error.stack||String(error);}}
    summary.finishedAt=new Date().toISOString();
    summary.rendererErrors=pageErrors;
    // Keep reports in the repository's CI output, never in the app profile.
    await fs.mkdir(outputDir,{recursive:true});
    await fs.writeFile(path.join(outputDir,"result.json"),JSON.stringify(summary,null,2)+"\n","utf8");
    await fs.writeFile(path.join(outputDir,"electron-output.log"),processOutput.join(""),"utf8");
    if(temporaryDir)await fs.rm(temporaryDir,{recursive:true,force:true});
  }
  if(failure){process.stderr.write("[mac-smoke] FAIL: "+(failure.stack||failure)+"\n");process.exitCode=1;}
})().catch(error=>{process.stderr.write("[mac-smoke] Cleanup failed: "+(error.stack||error)+"\n");process.exitCode=1;});
