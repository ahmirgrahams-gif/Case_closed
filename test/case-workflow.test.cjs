"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const workflow=require("../src/case-workflow.js");

const completed=()=>({
  resolved:true,
  steps:["Try a known-good HDMI cable.","Check the monitor input."],
  attemptedSteps:[0],actionResults:{0:"Same input and monitor; replacement cable restored the desktop."},
  theoryTestResult:"Only changing the cable restored the image, supporting a fault in the original cable.",
  planNotes:"Replaced the original HDMI cable and secured the new connection.",
  verification:["Picture remains stable.","Restart with the replacement cable."],verificationChecks:[0,1],
  verificationNotes:"Restarted twice and watched the desktop for ten minutes without losing the image."
});

test("methodology has the standard six stages independently of action/check count",()=>{
  assert.deepEqual(workflow.STAGES.map(stage=>stage.id),["identify","theory","test","plan","verify","document"]);
  assert.equal(workflow.STAGES[1].title,"Establish a theory of probable cause");
  assert.equal(workflow.STAGES[3].title,"Establish a plan of action and implement the solution");
  assert.equal(workflow.STAGES[5].title,"Document findings, actions, and outcomes");
  assert.ok(Object.isFrozen(workflow.STAGES));
});

test("answers preserve real question and choice wording with followups, without mutating the session",()=>{
  const session={answers:{screen:"yes",comparison:"cable"},answerLog:[
    {id:"screen",question:"Can the monitor display its own menu?",answer:"Yes, its menu appears",value:"yes"},
    {id:"comparison",question:"Which substitution restored the image?",answer:"A different cable",value:"cable"}
  ]};
  const before=JSON.stringify(session);
  const answers=workflow.collectAnswers(session,[{question:"Did the image survive a restart?",answer:"Yes, twice"}]);
  assert.deepEqual(answers,[
    {question:"Can the monitor display its own menu?",answer:"Yes, its menu appears"},
    {question:"Which substitution restored the image?",answer:"A different cable"},
    {question:"Did the image survive a restart?",answer:"Yes, twice"}
  ]);
  assert.equal(JSON.stringify(session),before);
});

test("legacy answer keys are marked as fallback instead of invented question wording",()=>{
  const answers=workflow.collectAnswers({answers:{ram_boot:"no_post",drive_location:"bios"}});
  assert.equal(answers.length,2);
  assert.match(answers[0].question,/Legacy answer.*original wording unavailable/);
  assert.equal(answers[0].answer,"no POST");
  assert.equal(answers[1].answer,"BIOS");
});

test("resolved outcome requires recorded action, theory test, plan, all checks and observed retest",()=>{
  assert.deepEqual(workflow.validateOutcome(completed()),{valid:true,errors:[]});
  const incompleteFields=[
    ["attemptedSteps",[]],
    ["actionResults",{0:"  "}],
    ["theoryTestResult","  "],
    ["planNotes",""],
    ["verificationNotes","\n\t"],
    ["verificationChecks",[0]],
    ["verification",[]]
  ];
  for(const [field,value] of incompleteFields){
    const result=workflow.validateOutcome({...completed(),[field]:value});
    assert.equal(result.valid,false,"Missing "+field+" must prevent resolved outcome");
    assert.ok(result.errors.length>0);
  }
});

test("duplicate checked entries cannot stand in for the missing verification task",()=>{
  const result=workflow.validateOutcome({...completed(),verificationChecks:[0,0]});
  assert.equal(result.valid,false);
  assert.match(result.errors.join(" "),/every verification check/);
});

test("structured values cannot masquerade as written observations",()=>{
  assert.equal(workflow.validateOutcome({...completed(),actionResults:{0:{observed:true}}}).valid,false);
  assert.equal(workflow.validateOutcome({...completed(),verificationNotes:true}).valid,false);
  assert.equal(workflow.validateOutcome({resolved:false,openReason:{text:"Needs follow-up"}}).valid,false);
});

test("all selected actions require observed results, including still-open cases",()=>{
  const input={...completed(),resolved:false,attemptedSteps:[0,1],openReason:"Need to test the original input after replacing the cable."};
  const invalid=workflow.validateOutcome(input);
  assert.equal(invalid.valid,false);
  assert.match(invalid.errors.join(" "),/attempted check 2/);
  const valid=workflow.validateOutcome({...input,actionResults:{...input.actionResults,1:"Correct input selected, but the original cable still gives no signal."}});
  assert.equal(valid.valid,true);
});

test("stale or malformed action/check indices cannot be saved as a valid outcome",()=>{
  for(const index of [-1,2,0.5,"0"]){
    const result=workflow.validateOutcome({...completed(),attemptedSteps:[index],actionResults:{[index]:"Image restored."}});
    assert.equal(result.valid,false,"Invalid attempted index "+index+" should fail");
  }
  assert.equal(workflow.validateOutcome({...completed(),verificationChecks:[0,1,2]}).valid,false);
});

test("a safe stop can be saved open with no attempts, but the next action or open reason is required",()=>{
  assert.equal(workflow.validateOutcome({resolved:false,steps:["Stop if unsafe."],attemptedSteps:[],openReason:"A burning smell was reported. Device left unplugged; refer to qualified service."}).valid,true);
  assert.equal(workflow.validateOutcome({resolved:false,attemptedSteps:[],openReason:"  "}).valid,false);
});

test("stage records retain answers, likely cause, actual results and outcome without turning suggestions into attempts",()=>{
  const session={symptom:"Monitor says no signal",answerLog:[{question:"Which substitution restored the image?",answer:"A different cable"}]};
  const report={
    hypothesis:{title:"Original HDMI cable is the leading suspect",reason:"The same monitor and input worked with another cable."},
    alternatives:["An intermittent connector is still possible."],
    steps:["Compare the original cable.","Review the monitor input."],
    theoryTest:"Change one component at a time.",verification:["Restart and confirm a picture."],prevention:"Avoid sharply bending the cable."
  };
  const meta={status:"Still open",attemptedSteps:[0],actionResults:{0:"The replacement cable restored the image.",1:"This must not be recorded as tried."},
    theoryTestResult:"The cable substitution changed the result.",planNotes:"Keep the known-good cable attached.",verificationChecks:[],verificationNotes:"Not yet restarted.",openReason:"Waiting for a restart and stability check.",notes:"User needs the system for class."};
  const stages=workflow.makeStages(session,report,meta);
  assert.equal(stages.length,6);
  const text=JSON.stringify(stages);
  for(const expected of [session.symptom,session.answerLog[0].question,report.hypothesis.title,meta.theoryTestResult,meta.planNotes,meta.actionResults[0],meta.verificationNotes,meta.openReason,meta.notes])assert.ok(text.includes(expected),expected);
  assert.ok(!text.includes(meta.actionResults[1]));
  assert.equal(stages[3].entries.filter(entry=>/actually tried/.test(entry.label)).length,1);
  assert.match(stages[4].entries[0].value,/\[ \] Restart/);
});
