const {test,expect}=require('@playwright/test');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(__dirname,'..','index.html')).href;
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


// These tests exercise renderer behavior using an explicit macOS bridge mock.
// They do not establish real macOS scans, login items, installation or file operations.
async function openPlatform(page,native,{deferCapabilities=false}={}){
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(({hasNative,deferCapabilities})=>{
  localStorage.setItem('caseClosedFirstRunTour_v2','done');
  window.__defenderRequests=0;
  window.__ollamaDownloads=0;
  window.__trashRequests=0;
  if(!hasNative)return;
  const startupReason='This Mac review build does not configure login startup. Open the app manually.';
  const monitor=()=>({background:false,notifications:true,autoStart:false,startupSupported:false,startupReason,
   monitor:{issues:[],history:{available:false,detections:[],reason:'Malware history is unavailable on macOS.'},checkedAt:null}});
  const capabilities={native:true,platform:'darwin',platformName:'macOS',architecture:'arm64',
    readOnlyHealthChecks:true,defenderQuickScan:false,defenderHistory:false,windowsSecurity:false,
    publisherSignature:false,fileReview:true,fileTrash:true,backgroundMonitoring:true,
    malwareScan:false,startupAtLogin:false,startupReason};
  window.caseClosedDevice={
   capabilities:()=>deferCapabilities?new Promise(resolve=>{window.__resolveCapabilities=()=>resolve(capabilities);}):Promise.resolve(capabilities),
   scan:async()=>({platform:'darwin',scannedAt:new Date().toISOString(),
    checks:[{id:'memory',title:'Memory snapshot',status:'unknown',summary:'Review Activity Monitor for memory pressure.',
     evidence:'8 GiB total; free memory alone does not determine pressure.',source:'OS memory snapshot',nextStep:'Open Activity Monitor.'}],
    limitations:['This Mac scan does not inspect malware, code signing or security-protection status.']}),
   requestDefenderQuickScan:async()=>{window.__defenderRequests++;throw Error('Windows only');},
   localStatus:async()=>({running:false,installed:[],message:'Ollama is not running.'}),
   localInvestigate:async()=>{throw Error('Model unavailable in this UI test');},
   openOllamaDownload:async()=>{window.__ollamaDownloads++;},
   cloudStatus:async()=>({configured:false,available:false,message:'Hosted AI is not configured.'}),
   monitorStatus:async()=>monitor(),monitorNow:async()=>monitor(),monitorSettings:async()=>monitor(),
   listHeldFiles:async()=>[],
   inspectFile:async()=>({name:'example.txt',path:'/Users/Tester/Downloads/example.txt',sha256:'example-hash',
    reasons:['User selected this file for a local metadata review.'],classification:'Not classified as malicious',canRecycle:true}),
   recycleFile:async()=>{window.__trashRequests++;return {moved:true,message:'File moved to Trash.'};},
   onLocalProgress:()=>()=>{},onShowPage:()=>{}
  };
 },{hasNative:native,deferCapabilities});
 await page.goto(url);
 if(native&&!deferCapabilities)await expect(page.locator('body')).toHaveClass(/native-mac/);
 return errors;
}
async function monitorAnswers(page){
 for(const value of ['yes','yes','cable'])await page.locator('[data-answer-value="'+value+'"]').click();
}

test('macOS exposes its supported scan, file and Ollama controls without Windows-only actions',async({page})=>{
 const errors=await openPlatform(page,true);
 await expect(page.locator('body')).not.toHaveClass(/native-win/);
 await navigateTo(page,'scan');
 await expect(page.locator('#defender-request')).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Windows Security · Quick Scan'})).toHaveCount(0);
 await expect(page.locator('#app')).toContainText('Checks available memory, CPU activity and storage on this Mac.');
 await page.locator('#scan-now').click();
 await expect(page.getByRole('heading',{name:'Scan limits'})).toBeVisible();
 await expect(page.getByText('This Mac scan does not inspect malware, code signing or security-protection status.')).toBeVisible();
 expect(await page.evaluate(()=>window.__defenderRequests)).toBe(0);
 await navigateTo(page,'alerts');
 await expect(page.getByRole('heading',{name:'Microsoft Defender detection history'})).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'macOS security limits'})).toBeVisible();
 await expect(page.locator('#alert-toggle-startup')).toBeDisabled();
 await expect(page.locator('#startup-reason')).toContainText('does not configure login startup');
 await expect(page.locator('#app')).toContainText('menu bar');
 await expect(page.locator('#app')).not.toContainText('signing in to Windows');
 await page.locator('#file-inspect').click();
 await expect(page.getByText('This file inspection does not check macOS code signing or malware.')).toBeVisible();
 await expect(page.locator('#app')).not.toContainText('Publisher signature:');
 await expect(page.locator('#file-recycle')).toHaveText('Move to Trash');
 await page.locator('#file-recycle').click();
 await expect(page.getByText('File moved to Trash.')).toBeVisible();
 expect(await page.evaluate(()=>window.__trashRequests)).toBe(1);
 await navigateTo(page,'smart');
 await openDetails(page,'case-ai-options');
 await expect(page.getByRole('button',{name:'Get Ollama for macOS',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Get Ollama for Windows',exact:true})).toHaveCount(0);
 await page.locator('#local-install-ollama').click();
 expect(await page.evaluate(()=>window.__ollamaDownloads)).toBe(1);
 await expect(page.locator('.platform-guidance')).toContainText('do not open or reseat integrated memory or storage');
 await navigateTo(page,'tour');
 for(let i=0;i<3;i++)await page.locator('#tour-next').click();
 await expect(page.getByRole('dialog')).toContainText('this Mac');
 await expect(page.getByRole('dialog')).not.toContainText('Windows Security');
 expect(errors).toEqual([]);
});

test('macOS guided investigation saves and reloads the complete observed resolution',async({page})=>{
 const errors=await openPlatform(page,true);
 const symptom='Monitor says no signal';
 const result='On the same computer, monitor and input, changing only the cable restored the image.';
 const verification='Restarted twice and observed the same monitor displaying the desktop after each restart.';
 await navigateTo(page,'smart');
 await page.locator('#smart-report').fill(symptom);
 await page.locator('#smart-begin').click();
 await monitorAnswers(page);
 await expect(page.locator('.method-stage[data-workflow-stage]')).toHaveCount(6);
 await expect(page.getByText('Original display cable or cable connection',{exact:true})).toBeVisible();
 await page.locator('#smart-theory-result').fill(result);
 await page.locator('#smart-plan-notes').fill('Replaced the original display cable and kept the verified monitor input.');
 await page.locator('[data-attempt-index="0"]').check();
 await page.locator('[data-action-result="0"]').fill(result);
 for(const checkbox of await page.locator('.verify-step').all())await checkbox.check();
 await page.locator('#smart-verification-notes').fill(verification);
 await page.locator('#smart-fixed').click();
 await expect(page.getByText('Saved to your local casebook.')).toBeVisible();
 await page.reload();
 await navigateTo(page,'cases');
 await expect(page.locator('.saved-case')).toContainText(symptom);
 await expect(page.locator('.saved-case')).toContainText(result);
 await expect(page.locator('.saved-case')).toContainText(verification);
 const record=await page.evaluate(()=>JSON.parse(localStorage.getItem('ccai-cases-v1'))[0]);
 expect(record.resolved).toBe(true);
 expect(record.stages.map(stage=>stage.id)).toEqual(['identify','theory','test','plan','verify','document']);
 expect(record.actionResults['0']).toBe(result);
 expect(record.verificationNotes).toBe(verification);
 expect(errors).toEqual([]);
});

test('a capability refresh during a Casebook click preserves navigation after reload',async({page})=>{
 const errors=await openPlatform(page,true,{deferCapabilities:true});
 const symptom='Monitor says no signal';
 await page.evaluate(report=>localStorage.setItem('ccai-cases-v1',JSON.stringify([{
  id:'navigation-race',category:'Display',status:'Still open',report,
  created:'Navigation regression fixture',openReason:'Waiting for a verified replacement cable.'
 }])),symptom);
 await page.reload();
 await assertReloadedRecord(page,symptom);
 const casebook=page.locator('button[data-route="cases"]');
 const bounds=await casebook.boundingBox();
 expect(bounds).not.toBeNull();
 await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
 await page.mouse.down();
 // Reproduce the race explicitly: the capability response rerenders the page
 // between pointer-down and pointer-up, as a real native IPC response can.
 await page.evaluate(()=>window.__resolveCapabilities());
 await expect(page.locator('body')).toHaveClass(/native-mac/);
 await page.mouse.up();
 await expect(casebook).toHaveClass(/active/);
 expect(errors).toEqual([]);
 await expect(page.locator('.saved-case')).toContainText(symptom);
 await expect(page.locator('.saved-case')).toContainText('Waiting for a verified replacement cable.');
 expect(errors).toEqual([]);
});

test('browser preview keeps offline cases available without offering unavailable native controls',async({page})=>{
 const errors=await openPlatform(page,false);
 await navigateTo(page,'scan');
 await expect(page.getByRole('heading',{name:'Desktop app required'})).toBeVisible();
 await expect(page.locator('#scan-now')).toHaveCount(0);
 await expect(page.locator('#defender-request')).toHaveCount(0);
 await navigateTo(page,'alerts');
 await expect(page.getByRole('heading',{name:'Desktop app required'})).toBeVisible();
 await expect(page.locator('#file-inspect')).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Microsoft Defender detection history'})).toHaveCount(0);
 await navigateTo(page,'smart');
 await expect(page.locator('#local-install-ollama')).toHaveCount(0);
 await expect(page.locator('#local-download')).toHaveCount(0);
 await expect(page.locator('#smart-local-begin')).toHaveCount(0);
 await expect(page.locator('#smart-evidence-scan')).toHaveCount(0);
 await openDetails(page,'case-ai-options');
 await expect(page.getByText(/This browser preview provides offline guided troubleshooting/)).toBeVisible();
 await page.locator('#smart-report').fill('Monitor says no signal');
 await page.locator('#smart-begin').click();
 await monitorAnswers(page);
 await page.locator('#smart-open-reason').fill('A controlled cable comparison is needed on the affected computer; no physical checks were made in this browser preview.');
 await page.locator('#smart-notfixed').click();
 await expect(page.getByText('Saved to your local casebook.')).toBeVisible();
 expect(errors).toEqual([]);
});
