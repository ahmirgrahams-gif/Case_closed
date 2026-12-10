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
 assert.match(b.hypothesis.reason,/absent in Windows/);
 assert.match(b.hypothesis.reason,/unbacked-up files/);
 assert.equal(b.steps.length,6);
});

const everydayHardwareCases=[
 ["My PC beeps after I added new RAM","ram-hardware"],
 ["My laptop won't boot after upgrading RAM","ram-hardware"],
 ["My computer does not detect my new SSD","drive-hardware"],
 ["My hard drive is missing after reboot","drive-hardware"],
 ["My external monitor says no signal","no-signal-hardware"],
 ["My PC will not turn on","power-hardware"]
];
for(const [symptom,expected] of everydayHardwareCases){
 test("typed hardware intake: "+symptom,()=>{
  assert.equal(scope.assessScope(symptom).allowed,true,"Scope rejected "+symptom);
  const session=engine.createSession(symptom);
  assert.equal(session.profile.id,expected);
  for(let i=0;i<3;i++){const q=engine.nextQuestion(session);assert.ok(q);engine.answer(session,q.id,q.choices[0].value);}
  assert.equal(engine.explain(session).steps.length,6);
 });
}
test("monitor diagnosis and first action differ for restored cable versus devices without power",()=>{
 const symptom="My monitor says no signal";
 function check(answers){const s=engine.createSession(symptom);for(const v of answers){const q=engine.nextQuestion(s);engine.answer(s,q.id,v);}return engine.explain(s);}
 const cable=check(["yes","yes","cable"]);
 const power=check(["no","no","no"]);
 assert.notEqual(cable.steps[0],power.steps[0]);
 assert.match(cable.steps[0],/cable|input/i);
 assert.match(power.steps[0],/power|outlet/i);
 assert.match(power.hypothesis.reason,/power/i);
 assert.equal(cable.steps.length,6);
 assert.equal(power.steps.length,6);
});

function investigate(symptom, values) {
  const session=engine.createSession(symptom);
  for(const value of values){
    const current=engine.nextQuestion(session);
    assert.ok(current,"A diagnostic question must remain");
    engine.answer(session,current.id,value);
  }
  assert.equal(engine.nextQuestion(session),null);
  return {session,report:engine.explain(session)};
}

const distinctScenarios=[
  {name:"desktop without an external power comparison",symptom:"My PC has no power",answers:["none","desktop","no"],title:/External power delivery/,first:/known-working outlet.*external PSU switch/i},
  {name:"laptop still dead after a compatible charger test",symptom:"My computer stopped turning on",answers:["none","laptop","yes"],title:/Laptop charging or internal power/,first:/known-working outlet.*did not restore.*charging indicator/i},
  {name:"RAM upgrade beeps but original memory works",symptom:"My PC beeps after I added new RAM",answers:["beeps","yes","yes"],title:/New RAM compatibility/,first:/original or known-compatible RAM works/i},
  {name:"SATA HDD absent in firmware with unbacked-up files",symptom:"My hard drive is missing after reboot",answers:["bios","yes","sata"],title:/SATA connection, power/,first:/SATA.*BIOS\/UEFI.*unbacked-up files/i},
  {name:"NVMe visible in firmware but absent in Windows",symptom:"My computer does not detect my new SSD",answers:["windows","no","nvme"],title:/Windows storage visibility/,first:/visible in BIOS\/UEFI.*Disk Management/i},
  {name:"single cable substitution restores monitor",symptom:"Monitor says no signal",answers:["yes","yes","cable"],title:/Original display cable/,first:/only the cable changed/i}
];
for(const scenario of distinctScenarios){
  test("distinct hardware outcome: "+scenario.name,()=>{
    assert.equal(scope.assessScope(scenario.symptom).allowed,true);
    const {session,report}=investigate(scenario.symptom,scenario.answers);
    assert.match(report.hypothesis.title,scenario.title);
    assert.match(report.steps[0],scenario.first);
    assert.equal(report.steps.length,6);
    assert.equal(session.answerLog.length,3);
    assert.ok(report.theoryTest.length>20);
    assert.ok(report.prevention.length>20);
    assert.equal(report.certainty,"Unconfirmed");
  });
}

test("ordinary wording and typographic apostrophes select the appropriate hardware guide",()=>{
  const cases=[
    ["My PC has no power","power-hardware"],
    ["My computer stopped turning on","power-hardware"],
    ["My laptop won’t turn on","power-hardware"],
    ["My PC isn’t turning on","power-hardware"],
    ["My PC wont start","power-hardware"],
    ["My computer has no lights or fans","power-hardware"],
    ["My PC beeps after I added new RAM","ram-hardware"],
    ["My laptop won’t boot after upgrading RAM","ram-hardware"],
    ["I installed new memory and now my computer beeps","ram-hardware"],
    ["My DIMM is not being detected","ram-hardware"],
    ["My SSD isn’t showing up","drive-hardware"],
    ["My computer cannot see the new solid-state drive","drive-hardware"],
    ["My external drive keeps disappearing","drive-hardware"],
    ["My NVMe SSD is not detected","drive-hardware"],
    ["My screen is black","no-signal-hardware"],
    ["My monitor stopped working","no-signal-hardware"]
  ];
  for(const [symptom,id] of cases){
    assert.equal(scope.assessScope(symptom).allowed,true,symptom);
    assert.equal(engine.detect(symptom).id,id,symptom);
  }
});

test("monitor cable, input and monitor substitutions produce distinct causes and controlled tests",()=>{
  const reports=["cable","input","monitor"].map(value=>investigate("Monitor says no signal",["yes","yes",value]).report);
  assert.equal(new Set(reports.map(report=>report.hypothesis.title)).size,3);
  assert.match(reports[0].theoryTest,/change only the video cable/);
  assert.match(reports[1].steps[0],/input name.*physical port/);
  assert.match(reports[2].steps[0],/same cable and computer output/);
  assert.match(reports[2].steps[4],/monitor service/);
});

test("monitor no-power branch stops and escalates before a display-parts plan",()=>{
  const {report}=investigate("Monitor says no signal",["no","no","no"]);
  assert.equal(report.hypothesis.title,"Both devices lack power");
  assert.match(report.steps[0],/power.*computer and monitor/i);
  assert.match(report.steps[4],/power remains absent.*stop.*qualified service.*case open/i);
  assert.ok(!report.steps.some(step=>/reseat the video cable|test a known-good cable|changing graphics drivers/i.test(step)));
  const oneOff=investigate("Monitor says no signal",["yes","no","cable"]).report;
  assert.match(oneOff.hypothesis.title,/Computer power/);
  assert.match(oneOff.steps[0],/power for the computer/);
});

test("display uncertainty changes the required power observation",()=>{
  const confirmed=investigate("Monitor says no signal",["yes","yes","untested"]).report;
  const unknown=investigate("Monitor says no signal",["unknown","unsure","untested"]).report;
  assert.notEqual(confirmed.steps[1],unknown.steps[1]);
  assert.match(unknown.steps[1],/Power observations are incomplete/);
});

test("storage interface selects USB, SATA or NVMe actions instead of displaying all three",()=>{
  const reports={};
  for(const interfaceType of ["usb","sata","nvme"]){reports[interfaceType]=investigate("My SSD is missing",["bios","no",interfaceType]).report;}
  assert.match(reports.usb.steps[1],/external USB/);
  assert.match(reports.usb.steps[2],/USB data cable.*direct USB port/);
  assert.doesNotMatch(reports.usb.steps.join(" "),/reseat|SATA data|M\.2 module/);
  assert.match(reports.sata.steps[1],/both the SATA data cable and SATA power connection/);
  assert.match(reports.nvme.steps[1],/slot supports.*protocol and size/);
  assert.match(reports.nvme.steps[2],/reseat the M\.2 module/);
  assert.equal(new Set(Object.values(reports).map(report=>report.hypothesis.title)).size,3);
});

test("drive data answer stops repeated tests when intermittent storage holds unbacked-up files",()=>{
  const protectedData=investigate("My external drive keeps disappearing",["sometimes","yes","usb"]).report;
  const noImportantData=investigate("My external drive keeps disappearing",["sometimes","no","usb"]).report;
  assert.match(protectedData.steps[0],/unbacked-up files/);
  assert.match(protectedData.steps[2],/stop substitution tests.*recovery advice/);
  assert.match(noImportantData.steps[2],/known-good USB data cable/);
  assert.notEqual(protectedData.theoryTest,noImportantData.theoryTest);
});

test("desktop versus laptop and completed power tests change the next action",()=>{
  const desktop=investigate("My PC has no power",["none","desktop","no"]).report;
  const laptop=investigate("My laptop has no power",["none","laptop","no"]).report;
  const tested=investigate("My laptop has no power",["none","laptop","yes"]).report;
  const partial=investigate("My laptop has no power",["none","laptop","partial"]).report;
  const running=investigate("My PC will not turn on",["running","desktop","yes"]).report;
  assert.match(desktop.steps[0],/external PSU switch/);
  assert.match(laptop.steps[0],/approved charger rating\/connector/);
  assert.match(tested.steps[0],/did not restore power.*charging indicator/);
  assert.match(tested.steps[1],/do not repeat the same test/);
  assert.match(partial.steps[0],/missing external power comparison/);
  assert.match(running.hypothesis.title,/Display or POST/);
  assert.match(running.steps[0],/monitor's power\/input/);
});

test("RAM startup, change history and known-compatible comparison affect the plan",()=>{
  const booting=investigate("My RAM is missing",["boots","no","untested"]).report;
  const beeping=investigate("My RAM is missing",["beeps","no","untested"]).report;
  const changed=investigate("My RAM is missing",["beeps","yes","untested"]).report;
  const compared=investigate("My RAM is missing",["beeps","yes","yes"]).report;
  const failed=investigate("My RAM is missing",["beeps","yes","no"]).report;
  const noPower=investigate("My RAM is missing",["no_power","yes","untested"]).report;
  assert.match(booting.steps[0],/installed and usable memory/);
  assert.match(beeping.steps[0],/exact beep count/);
  assert.notEqual(beeping.steps[2],changed.steps[2]);
  assert.match(changed.steps[2],/newly installed RAM/);
  assert.match(compared.hypothesis.title,/New RAM compatibility/);
  assert.match(failed.steps[4],/Do not keep repeating the same substitution/);
  assert.match(noPower.steps[4],/no power returns.*stop/i);
});

test("accepted hardware and generic answers retain the exact human-readable question and choice",()=>{
  for(const symptom of ["Monitor says no signal","My Wi-Fi keeps disconnecting every few minutes."]){
    const session=engine.createSession(symptom);
    const expected=[];
    while(engine.nextQuestion(session)){
      const current=engine.nextQuestion(session),choice=current.choices[0];
      expected.push({id:current.id,question:current.text,answer:choice.label,value:choice.value});
      engine.answer(session,current.id,choice.value);
    }
    assert.equal(expected.length,3);
    assert.deepEqual(session.answerLog,expected);
    assert.throws(()=>engine.answer(session,expected[0].id,expected[0].value));
    assert.deepEqual(session.answerLog,expected,"Rejected answers must not alter the evidence log");
  }
});

test("invalid choices leave both answers and readable evidence unchanged",()=>{
  const session=engine.createSession("Monitor says no signal");
  assert.throws(()=>engine.answer(session,"screen","invented"),/offered answers/);
  assert.deepEqual(session.answers,{});
  assert.deepEqual(session.answerLog,[]);
});

test("all hardware shortcuts pass scope and reach their intended guide",()=>{
  const expected={"RAM not detected":"ram-hardware","SSD missing":"drive-hardware","HDD missing":"drive-hardware","PC will not turn on":"power-hardware","Monitor says no signal":"no-signal-hardware"};
  for(const [title,id] of Object.entries(expected)){
    const starter=engine.starters.find(item=>item.title===title);
    assert.ok(starter,title);
    assert.equal(scope.assessScope(starter.text).allowed,true,title);
    assert.equal(engine.createSession(starter.text).profile.id,id,title);
  }
});


test("current no-power evidence outranks an earlier working-RAM comparison",()=>{
  const {report}=investigate("My PC has stopped working after a RAM change",["no_power","yes","yes"]);
  assert.equal(report.hypothesis.title,"Power must be restored before RAM testing");
  assert.match(report.steps[0],/no lights or fans.*known-working outlet/i);
  assert.match(report.hypothesis.reason,/Current lack of power takes priority/);
  assert.match(report.alternatives.join(" "),/external switch.*Internal power fault/);
  assert.doesNotMatch(report.alternatives.join(" "),/unsupported.*RAM|slot/i);
  assert.match(report.steps[4],/no power returns.*stop/i);
});
