const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(__dirname,'..','index.html')).href;
test.use({viewport:{width:1366,height:768}});

// Every saved observation below is synthetic UI-test data. These tests prove
// recording, navigation and verification gates, not a physical monitor repair.
async function openApp(page,{showTour=false}={}){
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(firstRun=>{
  if(!firstRun)localStorage.setItem('caseClosedFirstRunTour_v2','done');
  window.__optionalCalls={local:0,cloud:0,scan:0};
  window.caseClosedDevice={
   capabilities:async()=>({native:true,platform:'win32',platformName:'Windows',
    readOnlyHealthChecks:true,defenderQuickScan:false,defenderHistory:false,
    windowsSecurity:false,publisherSignature:false}),
   localStatus:async()=>{window.__optionalCalls.local++;return {running:false,installed:[]};},
   cloudStatus:async()=>{window.__optionalCalls.cloud++;return {available:false,configured:false};},
   scan:async()=>{window.__optionalCalls.scan++;return {checks:[]};},
   localInvestigate:async()=>{throw Error('No AI requests belong in the focused demo');},
   onShowPage:()=>{},onLocalProgress:()=>()=>{}
  };
 },showTour);
 await page.goto(url);
 await expect(page.locator('body')).toHaveClass(/native-win/);
 return errors;
}
async function preview(page,name){
 const folder=path.resolve('dist','presentation-preview');
 await fs.mkdir(folder,{recursive:true});
 await page.screenshot({path:path.join(folder,name+'.png'),fullPage:true});
}
async function startMonitor(page,lastAnswer='untested'){
 await page.locator('#start-demo').click();
 await expect(page.locator('#smart-report')).toHaveValue('Monitor says no signal');
 await page.locator('#smart-begin').click();
 for(const value of ['yes','yes',lastAnswer])await page.locator('[data-answer-value="'+value+'"]').click();
 await expect(page.locator('[data-demo-stage="theory"]')).toHaveAttribute('aria-current','step');
}
async function goStage(page,id){
 await page.locator('[data-demo-stage="'+id+'"]').click();
 await expect(page.locator('.investigation-record .method-stage:visible')).toHaveCount(1);
 await expect(page.locator('.investigation-record [data-workflow-stage="'+id+'"]')).toBeVisible();
}
async function readCases(page){
 return page.evaluate(()=>JSON.parse(localStorage.getItem('ccai-cases-v1')||'[]'));
}

test('first-run welcome enters the real demo directly without answers, evidence or AI setup',async({page})=>{
 const errors=await openApp(page,{showTour:true});
 await expect(page.getByRole('dialog')).toBeVisible();
 await page.locator('#tour-start-demo').click();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(page.locator('body')).toHaveClass(/presentation-mode/);
 await expect(page.locator('#smart-report')).toHaveValue('Monitor says no signal');
 await expect(page.locator('.demo-progress li')).toHaveCount(6);
 await expect(page.locator('#case-ai-options')).toHaveCount(0);
 await expect(page.locator('#smart-evidence-scan')).toHaveCount(0);
 await expect(page.locator('#smart-fixed')).toHaveCount(0);
 expect(await readCases(page)).toEqual([]);
 await page.locator('#smart-begin').click();
 await expect(page.getByText('QUESTION 1 OF 3',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>window.__optionalCalls)).toEqual({local:0,cloud:0,scan:0});
 expect(errors).toEqual([]);
});

test('the focused navigation is keyboard accessible and exiting the demo preserves observations',async({page})=>{
 const errors=await openApp(page);
 await expect(page.locator('.nav-primary button')).toHaveCount(3);
 await expect(page.locator('button[data-route="scan"]')).not.toBeVisible();
 await page.locator('#nav-more').focus();
 await page.keyboard.press('Enter');
 await expect(page.locator('#nav-more')).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('button[data-route="scan"]')).toBeVisible();
 await page.keyboard.press('Enter');
 await expect(page.locator('#nav-more')).toHaveAttribute('aria-expanded','false');
 await preview(page,'home-laptop');
 await startMonitor(page);
 await goStage(page,'test');
 const observation='Synthetic UI test: the input label was observed, but a controlled comparison is still pending.';
 await page.locator('#smart-theory-result').fill(observation);
 await page.locator('#demo-exit').click();
 await expect(page.locator('body')).not.toHaveClass(/presentation-mode/);
 await expect(page.locator('#smart-theory-result')).toHaveValue(observation);
 await expect(page.locator('.investigation-record .method-stage:visible')).toHaveCount(6);
 await expect(page.locator('#case-ai-options')).toBeVisible();
 expect(await readCases(page)).toEqual([]);
 expect(errors).toEqual([]);
});

test('an untested presentation case stays honest and saves a complete open handoff',async({page})=>{
 const errors=await openApp(page);
 await startMonitor(page,'untested');
 await expect(page.locator('.attempt-step:checked')).toHaveCount(0);
 await expect(page.locator('.verify-step:checked')).toHaveCount(0);
 await expect(page.locator('#smart-theory-result')).toHaveValue('');
 await expect(page.locator('#smart-plan-notes')).toHaveValue('');
 await expect(page.locator('#smart-verification-notes')).toHaveValue('');
 await goStage(page,'document');
 await expect(page.getByRole('button',{name:'Save resolved case',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'Save open case',exact:true}).click();
 expect(await readCases(page)).toEqual([]);
 await expect(page.getByRole('alert')).toContainText('why the case is still open');
 const reason='Synthetic presentation case: no affected monitor or replacement cable is available. School IT must compare the input and cable on the affected setup.';
 await page.locator('#smart-open-reason').fill(reason);
 await page.locator('#smart-tech-notes').fill('Automated acceptance example only; no physical checks or repair were performed.');
 await page.locator('#smart-notfixed').click();
 await expect(page.getByText('Saved to your local casebook.',{exact:true})).toBeVisible();
 await page.locator('#demo-view-case').click();
 await expect(page.locator('.saved-case .status')).toContainText('OPEN');
 await expect(page.locator('.saved-case')).toContainText(reason);
 await expect(page.locator('.saved-case')).toContainText('No physical checks were recorded as attempted.');
 const [record]=await readCases(page);
 expect(record.resolved).toBe(false);
 expect(record.attemptedSteps).toEqual([]);
 expect(record.verificationChecks).toEqual([]);
 expect(record.theoryTestResult).toBe('');
 expect(record.openReason).toBe(reason);
 expect(record.stages.map(stage=>stage.id)).toEqual(['identify','theory','test','plan','verify','document']);
 expect(record.answers.some(answer=>answer.answer==='Not tested yet')).toBe(true);
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#demo-download-ticket').click()]);
 const ticket=await fs.readFile(await download.path(),'utf8');
 expect(ticket).toContain('Monitor says no signal');
 expect(ticket).toContain(reason);
 await preview(page,'open-case-synthetic');
 expect(errors).toEqual([]);
});

test('the presentation preserves evidence between stages and requires a real record before resolved saving',async({page})=>{
 const errors=await openApp(page);
 await startMonitor(page,'cable');
 await expect(page.getByText('Original display cable or cable connection',{exact:true})).toBeVisible();
 await expect(page.locator('.demo-fact')).toContainText('Power and video signal are separate');
 const specimen={
  theory:'Synthetic acceptance observation: replacing only the cable restored the image on the same computer, monitor and input.',
  plan:'Synthetic acceptance plan: replace the original cable, keep the working input and repeat the original task.',
  result:'Synthetic acceptance result: the original cable showed no image; the replacement displayed the desktop with other conditions unchanged.',
  retest:'Synthetic acceptance retest: the same monitor displayed the desktop after two restarts and remained stable for ten minutes.'
 };
 await page.locator('#demo-next').click();
 await expect(page.locator('[data-workflow-stage="test"]')).toBeVisible();
 await expect(page.locator('.demo-fact')).toContainText('Change one variable at a time');
 await page.locator('#smart-theory-result').fill(specimen.theory);
 await page.locator('#demo-back').click();
 await page.locator('#demo-next').click();
 await expect(page.locator('#smart-theory-result')).toHaveValue(specimen.theory);
 await page.locator('#demo-next').click();
 await expect(page.locator('.attempt-step')).toHaveCount(6);
 await expect(page.locator('.attempt-step:visible')).toHaveCount(1);
 await page.locator('#smart-plan-notes').fill(specimen.plan);
 await page.locator('[data-attempt-index="0"]').check();
 await page.locator('[data-action-result="0"]').fill(specimen.result);
 await preview(page,'recording-stage-synthetic');
 await page.locator('#demo-next').click();
 await expect(page.locator('.demo-fact')).toContainText('Verification repeats the original task');
 for(const check of await page.locator('.verify-step').all())await check.check();
 await expect(page.locator('#smart-fixed')).toBeDisabled();
 await page.locator('#smart-verification-notes').fill(specimen.retest);
 await page.locator('#demo-next').click();
 await page.locator('#smart-tech-notes').fill('Synthetic automated UI example. This test did not perform a physical monitor repair.');
 await expect(page.locator('#smart-save-hint')).toContainText('Ready to save as resolved.');
 await expect(page.getByRole('button',{name:'Save resolved case',exact:true})).toBeEnabled();
 await page.locator('#smart-fixed').click();
 await page.locator('#demo-view-case').click();
 await expect(page.locator('.saved-case .status')).toContainText('RESOLVED');
 await expect(page.locator('.saved-case')).toContainText(specimen.result);
 await expect(page.locator('.saved-case')).toContainText(specimen.retest);
 await preview(page,'saved-case-synthetic');
 const [record]=await readCases(page);
 expect(record.resolved).toBe(true);
 expect(record.theoryTestResult).toBe(specimen.theory);
 expect(record.planNotes).toBe(specimen.plan);
 expect(record.actionResults['0']).toBe(specimen.result);
 expect(record.verificationNotes).toBe(specimen.retest);
 expect(record.attemptedSteps).toEqual([0]);
 await page.locator('#demo-exit').click();
 await expect(page.locator('.saved-case')).toContainText(specimen.result);
 expect(errors).toEqual([]);
});
