"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const api=require("../src/technician-report.js");
const workflow=require("../src/case-workflow.js");
const engine=require("../src/hardware-investigation.js")(require("../src/problem-analysis.js")(require("../src/offline-investigator.js")));

test("technician report includes six checks, diagnostic answers, alternatives and read-only evidence",()=>{
  const session=engine.createSession("My computer is not detecting the RAM after I installed it.",[{title:"Memory",status:"attention",summary:"Low available memory",evidence:"5% free",source:"OS memory"}]);
  for(let index=0;index<3;index++){const question=engine.nextQuestion(session);engine.answer(session,question.id,question.choices[0].value);}
  const result=engine.explain(session);
  const ticket=api.fromInvestigation(session,result,[0],"Still open",{id:"CC-123",analysisSource:"Offline rules",openReason:"Needs a controlled module comparison."});
  assert.equal(ticket.steps.length,6);
  assert.equal(ticket.questions.length,3);
  assert.ok(ticket.possibilities.length>=2);
  assert.equal(ticket.likelyCause,result.hypothesis.title);
  const text=api.format(ticket);
  assert.match(text,/Ticket: CC-123/);
  assert.match(text,/OS memory/);
  assert.match(text,/\[x\]/);
  assert.match(text,/Privacy: Review this report/);
  assert.match(text,/WORKFLOW STAGES \(STANDARD SIX-STEP METHOD\)/);
  assert.match(text,/SIX SUGGESTED CHECKS \/ TROUBLESHOOTING ACTIONS - IN ORDER/);
  assert.match(text,/6\. Document findings, actions, and outcomes/);
  assert.doesNotMatch(text,/Identify \[TRIED\]|Protect \[|Isolate \[/);
});

function sampleTicket(){
  const session={profile:{name:"Monitor shows no signal"},symptom:"Monitor says no signal",answerLog:[
    {id:"comparison",question:"Which substitution restored the image?",answer:"A different cable",value:"cable"}
  ]};
  const report={hypothesis:{title:"Original cable or its connector is the leading suspect",reason:"Changing only the cable restored the image."},alternatives:["Cable fault","Intermittent connector"],
    theoryTest:"Compare one cable at a time.",steps:["Identify the cable that worked.","Inspect the original cable safely.","Confirm selected input.","Retest with a known-good cable.","Document the replacement.","Restart and observe."],
    verification:["Image remains stable after restart."],prevention:"Avoid sharp cable bends."};
  const meta={id:"CC-monitor-123",created:"2026-12-10T10:00:00Z",attemptedSteps:[0,3],actionResults:{0:"The replacement cable worked on the same input.",3:"Original failed again; replacement restored picture."},
    theoryTestResult:"Only the cable substitution changed the result.",planNotes:"Replaced the original cable.",verificationNotes:"Restarted twice; stable for ten minutes.",
    notes:"Spare cable labeled for classroom use.",followups:[{question:"Did you keep the same input?",answer:"Yes"}],resolved:true};
  return api.fromInvestigation(session,report,[0],"Resolved — user verified",meta);
}

test("export and saved-case re-export retain readable answers, actual action results and verification narrative",()=>{
  const original=sampleTicket();
  const saved=JSON.parse(JSON.stringify({id:123,ticketId:original.id,created:original.created,category:original.category,report:original.symptom,status:original.status,resolved:true,
    answers:original.answers,likelyCause:original.likelyCause,reasoning:original.reasoning,possibilities:original.possibilities,
    theoryTest:original.theoryTest,theoryTestResult:original.theoryTestResult,planNotes:original.planNotes,
    steps:original.steps,attemptedSteps:original.attemptedSteps,actionResults:original.actionResults,
    verification:original.verification.map(value=>value.task),verificationChecks:[0],verificationNotes:original.verificationNotes,
    notes:original.notes,stages:original.stages,prevention:original.prevention
  }));
  const exported=api.fromSavedCase(saved);
  assert.deepEqual(exported.answers,original.answers);
  assert.deepEqual(exported.actionResults,original.actionResults);
  assert.deepEqual(exported.stages,original.stages);
  assert.equal(exported.likelyCause,original.likelyCause);
  assert.equal(exported.verificationNotes,original.verificationNotes);
  const text=api.format(exported);
  for(const expected of ["Which substitution restored the image?: A different cable","Did you keep the same input?: Yes",original.likelyCause,original.actionResults[3],original.theoryTestResult,original.planNotes,original.verificationNotes,original.notes])assert.ok(text.includes(expected),expected);
  assert.match(text,/1\. \[TRIED\]: Identify the cable that worked/);
  assert.match(text,/2\. \[NOT RECORDED AS TRIED\]: Inspect the original cable/);
  assert.match(text,/\[x\] Image remains stable/);
});

test("open-case export keeps explicit reason and does not infer attempted actions from a suggested plan",()=>{
  const ticket=api.fromSavedCase({id:7,report:"PC will not power on",status:"Still open",steps:["Check approved adapter."],attemptedSteps:[],openReason:"Damaged adapter reported; stop and arrange a qualified replacement.",notes:"No hardware was opened."});
  const text=api.format(ticket);
  assert.match(text,/WHY THE CASE IS STILL OPEN \/ NEXT ACTION/);
  assert.match(text,/Damaged adapter reported/);
  assert.match(text,/\[NOT RECORDED AS TRIED\]: Check approved adapter/);
  assert.doesNotMatch(text,/\[TRIED\]/);
});

test("a continued case resolved later retains its previous open reason as history",()=>{
  const ticket=sampleTicket();
  ticket.openReason="Waiting for the replacement cable before retesting.";
  const output=api.format(ticket);
  assert.match(output,/PREVIOUS OPEN REASON \(CASE NOW RESOLVED\)/);
  assert.match(output,/Waiting for the replacement cable before retesting/);
  assert.doesNotMatch(output,/WHY THE CASE IS STILL OPEN/);
  assert.ok(output.includes(ticket.verificationNotes));
});

test("legacy cases with missing stages/results and fewer than six actions remain exportable without fabricated observations",()=>{
  const old=api.fromSavedCase({id:123,report:"My laptop won't start",status:"Still open",findings:["response — none"],verification:["Try a boot"]});
  assert.match(api.format(old),/Try a boot/);
  assert.match(api.format(old),/Legacy answer record \(original wording unavailable\): response — none/);
  assert.match(api.format(old),/Not recorded in this saved case/);
  const modern=api.fromSavedCase({id:456,report:"SSD absent",steps:["Do not format"],attemptedSteps:[0],possibilities:["Failed cable","Drive fault"],verification:["Confirm detected"],verificationChecks:[0]});
  assert.match(api.format(modern),/Do not format/);
  assert.match(api.format(modern),/\[x\] Confirm detected/);
  assert.match(api.format(modern),/Observed result: Not recorded/);
  assert.equal(modern.stages.length,workflow.STAGES.length);
});

test("incomplete new investigations cannot be exported as a complete six-check investigation",()=>{
  assert.throws(()=>api.fromInvestigation({profile:{name:"Computer"}},{steps:["one"]}),/Complete the investigation/);
  assert.throws(()=>api.fromInvestigation({profile:{name:"Computer"}},{pendingQuestions:true,steps:Array(6).fill("Check")}),/Complete the investigation/);
});
