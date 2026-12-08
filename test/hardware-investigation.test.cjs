"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const base=require("../src/offline-investigator.js");
const middle=require("../src/problem-analysis.js")(base);
const engine=require("../src/hardware-investigation.js")(middle);
const scope=require("../src/support-scope.js");

const samples=[
 ["My computer is not detecting the RAM after I installed it.","ram-hardware",/reseat the RAM/i],
 ["My external monitor says no signal when my PC powers on.","no-signal-hardware",/video cable/i],
 ["My computer is not detecting my internal SSD drive.","drive-hardware",/format/i],
 ["My desktop PC won't turn on and there is no power.","power-hardware",/unplug/i]
];
for(const [symptom,kind,fix] of samples){
 test("hardware case: "+kind+" requires three questions then six safe steps",()=>{
   assert.equal(scope.assessScope(symptom).allowed,true);
   const s=engine.createSession(symptom);
   assert.equal(s.profile.id,kind);
   assert.equal(engine.explain(s).pendingQuestions,true);
   for(let i=0;i<3;i++){
     const question=engine.nextQuestion(s);
     assert.ok(question,"Expected question "+(i+1));
     assert.ok(question.choices.length>=2);
     engine.answer(s,question.id,question.choices[0].value);
   }
   assert.equal(engine.nextQuestion(s),null);
   const result=engine.explain(s);
   assert.equal(result.steps.length,6);
   assert.ok(result.alternatives.length>=2);
   assert.match(result.steps.join(" "),fix);
   assert.ok(result.verification.length>0);
 });
}
test("existing Wi-Fi cases still require three questions",()=>{
 const s=engine.createSession("My Wi-Fi keeps disconnecting every few minutes.");
 let count=0;
 while(engine.nextQuestion(s)&&count<5){const q=engine.nextQuestion(s);engine.answer(s,q.id,q.choices[0].value);count++;}
 assert.equal(count,3);
 assert.equal(engine.explain(s).steps.length,6);
});
test("question answers cannot skip questions",()=>{
 const s=engine.createSession(samples[0][0]);
 assert.throws(()=>engine.answer(s,"test","yes"),/no longer active/);
});

test("hardware answers change the cause prioritization instead of returning the same generic explanation",()=>{
 const symptom="My computer is not detecting my internal SSD drive.";
 const bios=engine.createSession(symptom);
 for(const value of ["bios","yes","nvme"]){const q=engine.nextQuestion(bios);engine.answer(bios,q.id,value);}
 const windows=engine.createSession(symptom);
 for(const value of ["windows","yes","nvme"]){const q=engine.nextQuestion(windows);engine.answer(windows,q.id,value);}
 const a=engine.explain(bios),b=engine.explain(windows);
 assert.notEqual(a.hypothesis.reason,b.hypothesis.reason);
 assert.match(a.hypothesis.reason,/BIOS\/UEFI/);
 assert.match(b.hypothesis.reason,/Windows disk\/controller/);
 assert.match(b.hypothesis.reason,/unbacked-up files/);
 assert.equal(b.steps.length,6);
});
