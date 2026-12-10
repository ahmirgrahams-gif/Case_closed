"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const workflow=require("../src/case-workflow.js");
const drafts=require("../src/case-drafts.js");
const tickets=require("../src/technician-report.js");
const engine=require("../src/hardware-investigation.js")(require("../src/problem-analysis.js")(require("../src/offline-investigator.js")));

// Execute the actual renderer state/actions rather than a duplicate model of
// them. Rendering and native requests are the only boundaries replaced here.
const source=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const start=source.indexOf('let smartReport=""');
const end=source.indexOf("function renderSmart(){",start);
assert.ok(start>=0&&end>start,"Renderer investigation helpers must be extractable for state regression tests");
const rendererHelpers=source.slice(start,end);
const copy=value=>JSON.parse(JSON.stringify(value));
function deferred(){
  let resolve,reject;
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  return {promise,resolve,reject};
}
function aiResult(label,mode){
  return {mode,summary:label,likely_cause:label+" possible cause",why:label+" evidence",
    steps:[label+" suggested check"],verification:[label+" retest"],confidence:"moderate"};
}
function createHarness(){
  const requests={local:[],cloud:[]},writes=[],storage=new Map();
  let renders=0;
  const context={
    window:{CaseClosedWorkflow:workflow,CaseClosedTicket:tickets,CaseClosedDrafts:drafts,caseClosedDevice:{}},
    CaseClosedOffline:engine,html:String,route:"smart",storeKey:"ccai-cases-v1",cases:[],preference:key=>storage.get(key)||null,
    localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>{storage.set(key,value);if(key==='ccai-cases-v1')writes.push({key,value});},removeItem:key=>storage.delete(key)},
    document:{getElementById:id=>id==="cloud-consent"?{checked:true}:null},
    confirm:()=>true,renderSmart:()=>{renders++;}
  };
  for(const provider of ["local","cloud"]){
    context.window.caseClosedDevice[provider+"Investigate"]=payload=>{
      const request={...deferred(),payload:copy(payload)};
      requests[provider].push(request);
      return request.promise;
    };
  }
  vm.createContext(context);
  vm.runInContext(rendererHelpers,context,{filename:"index.html investigation helpers"});
  const run=code=>vm.runInContext(code,context);
  const snapshot=code=>JSON.parse(run("JSON.stringify("+code+")"));
  function beginCase(symptom,complete=true){
    const session=engine.createSession(symptom);
    if(complete){
      for(let index=0;index<3;index++){
        const question=engine.nextQuestion(session);
        assert.ok(question,"Expected diagnostic question "+(index+1));
        engine.answer(session,question.id,question.choices[0].value);
      }
      assert.equal(engine.nextQuestion(session),null);
    }
    context.nextSession=session;
    run("offlineSession=nextSession; smartReport=nextSession.symptom; offlineStage=CaseClosedOffline.nextQuestion(offlineSession)?'questions':'results';");
    return session;
  }
  return {context,requests,writes,storage,run,snapshot,beginCase,renders:()=>renders};
}

for(const provider of ["local","cloud"]){
  const action=provider==="local"?"smartUseLocal":"smartUseCloud";
  const busy=provider==="local"?"localBusy":"liveBusy";
  for(const completion of ["success","error"]){
    test("stale "+provider+" "+completion+" cannot overwrite a restarted case or release its active request",async()=>{
      const harness=createHarness();
      harness.beginCase("My Wi-Fi disconnects every five minutes.");
      const oldPending=harness.run(action+"()");
      assert.equal(harness.requests[provider].length,1);
      harness.run("smartRestart()");
      harness.beginCase("My printer is connected but nothing prints.");
      const currentPending=harness.run(action+"()");
      assert.equal(harness.requests[provider].length,2,"Restart must allow a request for the new case");
      harness.run("verifiedChecks=[0]; technicianNotes='Printer case observations remain here.';");
      const rendersBefore=harness.renders();
      const old=harness.requests[provider][0];
      if(completion==="success")old.resolve(aiResult("OLD wireless answer",provider==="local"?"local":"live"));
      else old.reject(new Error("OLD wireless request failure"));
      await oldPending;
      const state=harness.snapshot("({symptom:offlineSession.symptom,liveResult,liveError,localError,verifiedChecks,technicianNotes,busy:"+busy+"})");
      assert.equal(state.symptom,"My printer is connected but nothing prints.");
      assert.equal(state.liveResult,null);
      assert.equal(state.liveError,"");
      assert.equal(state.localError,"");
      assert.deepEqual(state.verifiedChecks,[0]);
      assert.equal(state.technicianNotes,"Printer case observations remain here.");
      assert.equal(state.busy,true,"Old cleanup must not release the current request's busy guard");
      assert.equal(harness.renders(),rendersBefore,"Discarded work must not rerender another case");
      harness.requests[provider][1].resolve(aiResult("CURRENT printer answer",provider==="local"?"local":"live"));
      await currentPending;
      assert.equal(harness.run("liveResult.summary"),"CURRENT printer answer");
      assert.equal(harness.run(busy),false);
    });
  }

  test(provider+" requests keep the three intake answers when AI history exceeds the gateway limit",async()=>{
    const harness=createHarness();
    const session=harness.beginCase("My monitor says no signal.");
    const expectedIntake=session.answerLog.map(item=>({question:item.question,answer:item.answer}));
    assert.equal(expectedIntake.length,3);
    const followups=Array.from({length:7},(_,index)=>({question:"Follow-up "+(index+1),answer:"Observation "+(index+1)}));
    harness.context.followupHistory=followups;
    harness.run("liveAnswers=followupHistory;");
    const pending=harness.run(action+"()");
    const request=harness.requests[provider][0];
    assert.equal(request.payload.answers.length,8);
    assert.deepEqual(request.payload.answers.slice(0,3),expectedIntake);
    assert.deepEqual(request.payload.answers.slice(3),followups.slice(-5));
    assert.equal(request.payload.symptom,session.symptom);
    request.resolve(aiResult("Current monitor explanation",provider==="local"?"local":"live"));
    await pending;
    assert.equal(harness.run("investigationMeta().followups.length"),7,"Limiting an outbound request must not truncate the saved case history");
  });
}

test("calling smartSave directly cannot resolve a case with checked boxes alone",()=>{
  const harness=createHarness();
  harness.beginCase("My monitor says no signal.");
  harness.run("verifiedChecks=CaseClosedOffline.explain(offlineSession).verification.map((_,index)=>index); smartSave('Resolved by user · not independently tested');");
  assert.equal(harness.writes.length,0);
  assert.equal(harness.context.cases.length,0);
  assert.equal(harness.run("offlineSaved"),false);
  assert.match(harness.run("offlineError"),/observed retest|actually tried|probable-cause theory/);
  harness.run(`
    attemptedSteps=[0];
    caseDraft={actionResults:{0:'The same monitor and input worked with the replacement cable.'},
      theoryTestResult:'Changing only the cable restored the picture.',
      planNotes:'Replaced the original cable and retained the working input.',
      verificationNotes:'Restarted twice and observed a stable image for ten minutes.',
      openReason:'This stale open reason must not enter a resolved record.'};
    smartSave('Resolved by user · not independently tested');
  `);
  assert.equal(harness.writes.length,1);
  const saved=JSON.parse(harness.writes[0].value)[0];
  assert.equal(saved.resolved,true);
  assert.equal(saved.openReason,"");
  assert.equal(saved.actionResults[0],"The same monitor and input worked with the replacement cable.");
  assert.equal(saved.verificationNotes,"Restarted twice and observed a stable image for ten minutes.");
  assert.equal(saved.stages.length,6);
  harness.run("smartSave('Resolved by user · not independently tested')");
  assert.equal(harness.writes.length,1,"A repeated direct call must not create a duplicate saved case");
});

test("direct open-case saves require a reason and results for attempts, but permit a safe stop without attempts",()=>{
  const harness=createHarness();
  harness.beginCase("My PC will not turn on.");
  harness.run("smartSave('Still open · needs further investigation')");
  assert.equal(harness.writes.length,0);
  assert.match(harness.run("offlineError"),/why the case is still open/);
  harness.run("caseDraft.openReason='Approved replacement adapter unavailable; refer to school IT.'; attemptedSteps=[0]; smartSave('Still open · needs further investigation');");
  assert.equal(harness.writes.length,0);
  assert.match(harness.run("offlineError"),/observed result/);
  harness.run("attemptedSteps=[]; smartSave('Still open · needs further investigation');");
  assert.equal(harness.writes.length,1);
  const saved=JSON.parse(harness.writes[0].value)[0];
  assert.equal(saved.resolved,false);
  assert.deepEqual(saved.attemptedSteps,[]);
  assert.equal(saved.openReason,"Approved replacement adapter unavailable; refer to school IT.");
});

test("direct saves cannot bypass unanswered intake questions",()=>{
  const harness=createHarness();
  harness.beginCase("My monitor says no signal.",false);
  harness.run("caseDraft.openReason='Waiting for safe power checks.'; smartSave('Still open · needs further investigation');");
  assert.equal(harness.writes.length,0);
  assert.equal(harness.context.cases.length,0);
  assert.match(harness.run("offlineError"),/three diagnostic questions/);
});
