"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const engine=require("../src/hardware-investigation.js")(require("../src/problem-analysis.js")(require("../src/offline-investigator.js")));
const scope=require("../src/support-scope.js");

function investigate(values,symptom="My Mac does not detect my new SSD",api=engine){
  const session=api.createSession(symptom);
  assert.equal(session.profile.id,"drive-hardware");
  assert.equal(session.profile.targetOS,"macos");
  const questions=[];
  for(const value of values){
    const current=api.nextQuestion(session);
    assert.ok(current);
    questions.push(current);
    api.answer(session,current.id,value);
  }
  assert.equal(api.nextQuestion(session),null);
  const report=api.explain(session);
  assert.equal(report.steps.length,6);
  assert.equal(report.certainty,"Unconfirmed");
  return {session,questions,report};
}

test("explicit Mac SSD and hard-drive symptoms select applicable Mac observations",()=>{
  for(const symptom of [
    "My Mac does not detect my new SSD",
    "My MacBook external hard drive isn’t showing up",
    "My iMac hard disk is missing",
    "My external HDD is not detected on macOS",
    "My Mac mini external drive keeps disappearing",
    "My Mac does not detect a Windows-formatted SSD"
  ]){
    assert.equal(scope.assessScope(symptom).allowed,true,symptom);
    const {questions,report}=investigate(["unknown","unknown","unknown"],symptom);
    assert.equal(questions.length,3);
    assert.deepEqual(questions.map(q=>q.id),["location","data","hardware"]);
    assert.match(questions[0].text,/macOS/);
    assert.doesNotMatch(JSON.stringify(questions),/Windows|BIOS|UEFI|SATA|NVMe/);
    assert.match(report.steps[0],/Disk Utility.*Show All Devices/);
    assert.match(report.steps[1],/System Information/);
    assert.match(report.steps[2],/Identify.*whether storage is internal, USB or Thunderbolt/);
  }
});

test("Mac drive shortcut and typed intake reach the same unseeded guide",()=>{
  const starter=engine.starters.find(s=>s.title==="Mac drive missing");
  assert.ok(starter);
  assert.equal(scope.assessScope(starter.text).allowed,true);
  const s=engine.createSession(starter.text);
  assert.deepEqual(s.answers,{});
  assert.deepEqual(s.answerLog,[]);
  assert.equal(engine.explain(s).pendingQuestions,true);
  const typed=investigate(["disk_utility","no","usb"]);
  const shortcut=investigate(["disk_utility","no","usb"],starter.text);
  assert.deepEqual(shortcut.report,typed.report);
});

test("Mac Disk Utility visibility and device-only detection produce distinct leading checks",()=>{
  const visible=investigate(["disk_utility","no","usb"]).report;
  const deviceOnly=investigate(["system_information","no","usb"]).report;
  assert.notEqual(visible.hypothesis.title,deviceOnly.hypothesis.title);
  assert.notEqual(visible.steps[0],deviceOnly.steps[0]);
  assert.match(visible.steps[0],/mounted, locked or unrecognized/);
  assert.match(visible.steps[1],/Finder.*Sidebar/);
  assert.match(visible.steps[2],/existing volume.*Mount once/);
  assert.match(visible.steps[3],/keep the current working connection/);
  assert.match(deviceOnly.steps[0],/Distinguish a detected enclosure.*actual disk and volume/);
  assert.match(deviceOnly.theoryTest,/record where detection stops/);
});

test("Mac USB, Thunderbolt and internal answers change the physical plan",()=>{
  const usb=investigate(["missing","no","usb"]).report;
  const thunderbolt=investigate(["missing","no","thunderbolt"]).report;
  const internal=investigate(["missing","no","internal"]).report;
  assert.equal(new Set([usb,thunderbolt,internal].map(r=>r.hypothesis.title)).size,3);
  assert.match(usb.steps[2],/known-working USB data cable.*directly instead of through a hub/);
  assert.match(thunderbolt.steps[2],/known-working Thunderbolt data cable/);
  assert.match(thunderbolt.steps[2],/USB-C-shaped connector alone does not establish Thunderbolt compatibility/);
  assert.match(internal.steps[0],/Internal storage is absent.*model-specific recovery\/service/);
  assert.match(internal.steps.join(" "),/Do not open the Mac or reseat integrated storage or memory/);
  assert.match(internal.steps.join(" "),/macOS Recovery.*without erasing or reinstalling/);
  assert.doesNotMatch(internal.steps.join(" "),/use a known-working.*data cable|SATA power|reseat the M\.2/);
});

test("intermittent Mac storage with important or unknown data stops repeat tests",()=>{
  const disposable=investigate(["sometimes","no","usb"]).report;
  assert.match(disposable.steps[2],/known-working USB data cable/);
  for(const data of ["yes","unknown"]){
    const protectedData=investigate(["sometimes",data,"usb"]).report;
    assert.notEqual(protectedData.hypothesis.title,disposable.hypothesis.title);
    assert.match(protectedData.steps[0],/^Stop repeated connection and repair attempts/);
    assert.match(protectedData.steps[1],/information already available.*Do not stress the drive/);
    assert.match(protectedData.steps[2],/Do not repeat reconnect, mount or repair attempts/);
    assert.doesNotMatch(protectedData.steps.join(" "),/use a known-working.*data cable|use Mount once/);
    assert.match(protectedData.theoryTest,/data recovery before any further comparison/);
  }
});

test("data protection changes the Mac volume-mount action instead of merely appending a warning",()=>{
  const known=investigate(["disk_utility","no","usb"]).report;
  const unknown=investigate(["disk_utility","unknown","usb"]).report;
  assert.match(known.steps[2],/use Mount once/);
  assert.match(unknown.steps[2],/backup\/recovery guidance before mounting or repairing/);
  assert.doesNotMatch(unknown.steps[2],/use Mount once/);
  assert.match(unknown.steps[0],/do not write, run First Aid, initialize, erase or repartition/);
});

test("all Mac answer branches stay in Mac tools and require observed verification",()=>{
  for(const location of ["disk_utility","system_information","missing","sometimes","unknown"]){
    for(const data of ["yes","no","unknown"]){
      for(const hardware of ["usb","thunderbolt","internal","unknown"]){
        const {report}=investigate([location,data,hardware]);
        assert.doesNotMatch(JSON.stringify(report),/Windows|BIOS|UEFI|Device Manager|Disk Management|File Explorer/);
        assert.equal(new Set(report.steps).size,6,"Repeated checks for "+[location,data,hardware].join("/"));
        assert.match(report.steps[4],/save the observations.*qualified service or data recovery/);
        assert.match(report.verification.join(" "),/same|intended/);
        assert.match(report.verification.join(" "),/keep the case open/);
        assert.doesNotMatch(report.steps.join(" "),/click Erase|select Erase|run First Aid now|reset (?:NVRAM|SMC)|reinstall macOS/i);
      }
    }
  }
});

test("explicit Windows, Boot Camp and Mac-formatted disk reports keep PC observations",()=>{
  for(const symptom of [
    "My computer does not detect my new SSD",
    "My Windows PC does not detect a Mac-formatted SSD",
    "My PC does not detect a Mac-compatible SSD",
    "My Mac running Windows in Boot Camp does not detect the SSD"
  ]){
    const s=engine.createSession(symptom);
    assert.equal(s.profile.id,"drive-hardware");
    assert.equal(s.profile.targetOS,undefined,symptom);
    assert.equal(engine.nextQuestion(s).choices[0].value,"bios");
    for(const value of ["windows","no","nvme"]){const q=engine.nextQuestion(s);engine.answer(s,q.id,value);}
    assert.match(engine.explain(s).steps[0],/Disk Management and Device Manager/);
  }
});

test("Mac answer IDs and values round-trip without coercing old Windows choices",()=>{
  const original=investigate(["system_information","unknown","thunderbolt"]).session;
  const fresh=engine.createSession(original.symptom);
  assert.throws(()=>engine.answer(fresh,"location","bios"),/offered answers/);
  assert.deepEqual(fresh.answerLog,[]);
  for(const {id,value} of original.answerLog)engine.answer(fresh,id,value);
  assert.deepEqual(fresh.answerLog,original.answerLog);
  assert.deepEqual(engine.explain(fresh),engine.explain(original));
});

test("Mac browser and CommonJS engines produce matching guides",()=>{
  const context=vm.createContext({});
  for(const filename of ["offline-investigator.js","problem-analysis.js","hardware-investigation.js"]){
    vm.runInContext(fs.readFileSync(path.join(__dirname,"../src",filename),"utf8"),context,{filename});
  }
  const browser=context.CaseClosedOffline;
  const actual=investigate(["missing","yes","internal"],"My Mac does not detect my new SSD",browser);
  const expected=investigate(["missing","yes","internal"]);
  assert.deepEqual(JSON.parse(JSON.stringify(actual.report)),expected.report);
});
