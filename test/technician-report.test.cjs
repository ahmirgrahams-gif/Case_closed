"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const api=require("../src/technician-report.js");
const engine=require("../src/hardware-investigation.js")(require("../src/problem-analysis.js")(require("../src/offline-investigator.js")));
test("technician report includes exactly six steps, three answers, alternatives and read-only evidence",()=>{
 const session=engine.createSession("My computer is not detecting the RAM after I installed it.",[{title:"Memory",status:"attention",summary:"Low available memory",evidence:"5% free",source:"OS memory"}]);
 for(let i=0;i<3;i++){const q=engine.nextQuestion(session);engine.answer(session,q.id,q.choices[0].value);}
 const result=engine.explain(session);
 const ticket=api.fromInvestigation(session,result,[0],"Still open",{id:"CC-123",analysisSource:"Offline rules"});
 assert.equal(ticket.steps.length,6);
 assert.equal(ticket.questions.length,3);
 assert.ok(ticket.possibilities.length>=2);
 const txt=api.format(ticket);
 assert.match(txt,/Ticket: CC-123/);
 assert.match(txt,/reseat the RAM/i);
 assert.match(txt,/OS memory/);
 assert.match(txt,/\[x\]/);
 assert.match(txt,/Privacy: Review this report/);
});
test("saved case export preserves legacy cases and new full-step tickets",()=>{
 const old=api.fromSavedCase({id:123,report:"My laptop won't start",status:"Still open",verification:["Try a boot"]});
 assert.match(api.format(old),/No verification recorded|Try a boot/);
 const modern=api.fromSavedCase({id:456,report:"SSD absent",steps:["Do not format"],possibilities:["Failed cable","Drive fault"],verification:["Confirm detected"],verificationChecks:[0]});
 assert.match(api.format(modern),/Do not format/);
 assert.match(api.format(modern),/\[x\] Confirm detected/);
});
test("incomplete cases cannot be reported as a completed six-step investigation",()=>{
 assert.throws(()=>api.fromInvestigation({profile:{name:"Computer"}},{steps:["one"]}),/Complete the investigation/);
});
