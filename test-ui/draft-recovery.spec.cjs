const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(__dirname,'..','index.html')).href;
const draftKey='ccai-draft-v1',casesKey='ccai-cases-v1';
async function openApp(page,{deferredScan=false}={}){
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(withScan=>{
  localStorage.setItem('caseClosedFirstRunTour_v2','done');
  if(withScan)window.caseClosedDevice={
   capabilities:async()=>({native:true,platform:'win32',readOnlyHealthChecks:true}),
   scan:()=>new Promise(resolve=>{window.__finishScan=value=>{resolve(value);window.__scanSettled=true;};}),
   onShowPage:()=>{}
  };
 },deferredScan);
 await page.goto(url);return errors;
}
async function readDraft(page){return page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),draftKey);}
async function readCases(page){return page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'[]'),casesKey);}
async function beginMonitor(page){
 await page.locator('button[data-route="smart"]').click();
 await page.locator('#smart-report').fill('Monitor says no signal');
 await page.locator('#smart-begin').click();
 for(const value of ['yes','yes','cable'])await page.locator('[data-answer-value="'+value+'"]').click();
}
async function recordWork(page){
 await page.locator('#smart-theory-result').fill('Synthetic recovery test: only changing the cable restored the image.');
 await page.locator('#smart-plan-notes').fill('Synthetic recovery plan: keep the working input and repeat the original task after restarting.');
 await page.locator('[data-attempt-index="0"]').check();
 await page.locator('[data-action-result="0"]').fill('Synthetic recovery observation: replacement cable showed the desktop on the same input.');
}

test('partial answers and actual work survive reload without losing the draft when viewing Casebook',async({page})=>{
 const errors=await openApp(page);
 await page.locator('button[data-route="smart"]').click();
 await page.locator('#smart-report').fill('Monitor says no signal');
 const identity=await readDraft(page);
 await page.locator('#smart-begin').click();
 await page.locator('[data-answer-value="yes"]').click();
 await page.reload();
 await page.locator('#draft-resume').click();
 await expect(page.getByText('QUESTION 2 OF 3',{exact:true})).toBeVisible();
 await page.locator('[data-answer-value="yes"]').click();
 await page.locator('[data-answer-value="cable"]').click();
 await recordWork(page);
 const note='Synthetic technician note: return after restart; no completed verification is claimed.';
 await page.locator('#smart-tech-notes').fill(note);
 await page.locator('[data-verify-index="0"]').check();
 await expect(page.locator('#draft-status')).toHaveAttribute('data-state','saved');
 const snapshot=await readDraft(page);
 expect(snapshot.caseId).toBe(identity.caseId);expect(snapshot.created).toBe(identity.created);
 expect(snapshot.evidence).toEqual([]);expect(snapshot.session.answers).toHaveLength(3);
 await page.locator('button[data-route="cases"]').click();
 expect((await readDraft(page)).fields.notes).toBe(note);
 await page.reload();
 await page.locator('#draft-resume').click();
 await expect(page.locator('#smart-tech-notes')).toHaveValue(note);
 await expect(page.locator('#smart-theory-result')).toHaveValue(snapshot.fields.theoryTestResult);
 await expect(page.locator('[data-action-result="0"]')).toHaveValue(snapshot.fields.actionResults['0']);
 await expect(page.locator('[data-attempt-index="0"]')).toBeChecked();
 await expect(page.locator('[data-verify-index="0"]')).toBeChecked();
 await expect(page.locator('[data-verify-index="1"]')).not.toBeChecked();
 expect((await readDraft(page)).caseId).toBe(identity.caseId);
 expect(await readCases(page)).toEqual([]);expect(errors).toEqual([]);
});

test('a saved open case continues with the same identity and only changes on explicit resolved save',async({page})=>{
 const errors=await openApp(page);await beginMonitor(page);await recordWork(page);
 const reason='Synthetic handoff: waiting for the owner to restart and confirm the image remains stable.';
 await page.locator('#smart-open-reason').fill(reason);
 await page.locator('#smart-notfixed').click();
 expect(await readDraft(page)).toBeNull();
 // Exercise the readable-answer format already delivered in 0.12, not only new raw metadata.
 await page.evaluate(key=>{const records=JSON.parse(localStorage.getItem(key));delete records[0].resumeData;localStorage.setItem(key,JSON.stringify(records));},casesKey);
 const [original]=await readCases(page);
 await page.reload();await page.locator('button[data-route="cases"]').click();
 await page.locator('[data-case-continue]').click();
 await expect(page.locator('#smart-theory-result')).toHaveValue(original.theoryTestResult);
 const note='Synthetic continuation: completed the previously pending restart test.';
 await page.locator('#smart-tech-notes').fill(note);
 await page.locator('button[data-route="cases"]').click();
 expect(await readCases(page)).toEqual([original]);
 await page.locator('[data-case-continue]').click();
 await expect(page.locator('#smart-tech-notes')).toHaveValue(note);
 for(const check of await page.locator('.verify-step').all())await check.check();
 await page.locator('#smart-verification-notes').fill('Synthetic retest: same monitor displayed the desktop after two restarts and ten minutes of use.');
 await page.locator('#smart-fixed').click();
 const records=await readCases(page);
 expect(records).toHaveLength(1);expect(records[0].id).toBe(original.id);expect(records[0].created).toBe(original.created);
 expect(records[0].answers).toEqual(original.answers);expect(records[0].steps).toEqual(original.steps);
 expect(records[0].resolved).toBe(true);expect(records[0].openReason).toBe(reason);expect(records[0].notes).toBe(note);
 expect(await readDraft(page)).toBeNull();
 await page.reload();await page.locator('button[data-route="cases"]').click();
 await expect(page.locator('[data-case-continue]')).toHaveCount(0);
 await expect(page.locator('.saved-case')).toContainText('Previous open reason:');
 await expect(page.locator('.saved-case')).toContainText(reason);
 expect(await readCases(page)).toEqual(records);expect(errors).toEqual([]);
});

test('failed autosave is visible and draft export includes the latest in-memory observation',async({page})=>{
 const errors=await openApp(page);await beginMonitor(page);await recordWork(page);
 const durable=await readDraft(page);
 await page.evaluate(()=>{
  const original=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){if(key==='ccai-draft-v1')throw new DOMException('Synthetic quota failure','QuotaExceededError');return original.call(this,key,value);};
  window.__restoreStorage=()=>{Storage.prototype.setItem=original;};
 });
 const latest='Latest synthetic observation that could not be written to local storage.';
 await page.locator('#smart-tech-notes').fill(latest);
 await expect(page.locator('#draft-status')).toHaveAttribute('data-state','error');
 await expect(page.locator('#draft-status')).toContainText('Draft not saved');
 expect(await readDraft(page)).toEqual(durable);
 await page.locator('button[data-route="home"]').click();
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#draft-export').click()]);
 const exported=JSON.parse(await fs.readFile(await download.path(),'utf8'));
 expect(exported.fields.notes).toBe(latest);expect(exported.caseId).toBe(durable.caseId);
 await page.evaluate(()=>window.__restoreStorage());
 await page.locator('#draft-resume').click();
 await expect(page.locator('#smart-tech-notes')).toHaveValue(latest);
 await expect(page.locator('#draft-status')).toHaveAttribute('data-state','saved');
 expect((await readDraft(page)).fields.notes).toBe(latest);expect(errors).toEqual([]);
});

test('an unreadable Casebook preserves its bytes and does not block a valid draft from resuming',async({page})=>{
 const errors=await openApp(page);await beginMonitor(page);await recordWork(page);
 await page.evaluate(key=>localStorage.setItem(key,'{unreadable-casebook'),casesKey);
 await page.reload();
 await expect(page.locator('#app')).toContainText('saved Casebook could not be read');
 await page.locator('#draft-resume').click();
 await expect(page.locator('[data-action-result="0"]')).toHaveValue(/replacement cable/);
 await page.locator('#smart-open-reason').fill('Synthetic case still needs the complete restart test.');
 await page.locator('#smart-notfixed').click();
 await expect(page.locator('#app')).toContainText('The case could not be saved.');
 expect(await page.evaluate(key=>localStorage.getItem(key),casesKey)).toBe('{unreadable-casebook');
 expect(await readDraft(page)).not.toBeNull();
 await page.locator('button[data-route="cases"]').click();
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#casebook-export-raw').click()]);
 expect(await fs.readFile(await download.path(),'utf8')).toBe('{unreadable-casebook');
 expect(errors).toEqual([]);
});

test('incompatible legacy continuation is refused without changing saved records or creating fake answers',async({page})=>{
 const errors=await openApp(page);
 const legacy={id:'legacy-case',report:'Monitor says no signal',category:'Display',status:'Still open',created:'2026-12-01',notes:'Older record has no recoverable diagnostic answers.'};
 await page.evaluate(({key,record})=>localStorage.setItem(key,JSON.stringify([record])),{key:casesKey,record:legacy});
 await page.reload();await page.locator('button[data-route="cases"]').click();
 await page.locator('[data-case-continue]').click();
 await expect(page.locator('#casebook-notice')).toContainText('older case is missing');
 expect(await readCases(page)).toEqual([legacy]);expect(await readDraft(page)).toBeNull();
 await expect(page.locator('[data-ticket-download]')).toBeVisible();expect(errors).toEqual([]);
});

test('replacing or discarding meaningful unfinished work requires an explicit choice',async({page})=>{
 const errors=await openApp(page);await beginMonitor(page);await recordWork(page);
 const before=await readDraft(page);
 await page.locator('button[data-route="home"]').click();
 page.once('dialog',dialog=>dialog.dismiss());await page.locator('#start-demo').click();
 expect((await readDraft(page)).fields).toEqual(before.fields);
 page.once('dialog',dialog=>dialog.accept());await page.locator('#start-demo').click();
 const replacement=await readDraft(page);
 expect(replacement.caseId).not.toBe(before.caseId);expect(replacement.session).toBeNull();expect(replacement.fields.actionResults).toEqual({});
 await page.locator('button[data-route="home"]').click();
 page.once('dialog',dialog=>dialog.accept());await page.locator('#draft-discard').click();
 expect(await readDraft(page)).toBeNull();await expect(page.locator('#draft-resume')).toHaveCount(0);
 expect(errors).toEqual([]);
});

test('an intake scan finishing after questions start cannot inject evidence into the new session',async({page})=>{
 const errors=await openApp(page,{deferredScan:true});
 await page.locator('button[data-route="smart"]').click();
 await page.locator('#smart-report').fill('Monitor says no signal');
 await page.locator('#case-evidence-options > summary').click();
 await page.locator('#smart-evidence-scan').click();
 await page.locator('#smart-begin').click();
 await page.evaluate(()=>window.__finishScan({checks:[{id:'old',title:'Late synthetic scan observation',status:'ok',source:'Delayed test scan',summary:'Belongs to the earlier intake'}]}));
 await expect.poll(()=>page.evaluate(()=>window.__scanSettled)).toBe(true);
 expect((await readDraft(page)).evidence).toEqual([]);
 await expect(page.getByText('Late synthetic scan observation',{exact:true})).toHaveCount(0);
 expect(errors).toEqual([]);
});
