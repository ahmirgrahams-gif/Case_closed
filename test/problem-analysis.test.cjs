"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const offline=require("../src/problem-analysis.js")(require("../src/offline-investigator.js"));
const reports=[
  ["My laptop keeps showing a blue screen stop code 0x0000007E","bluescreen","Reliability Monitor"],
  ["My Bluetooth earbuds keep disconnecting from my laptop","bluetooth","Bluetooth"],
  ["Windows update fails at 94 percent with 0x80070005","updates","Update"],
  ["My USB external hard drive is not recognized","usb","USB"],
  ["My external monitor screen flickers randomly","display","Display"],
  ["My laptop battery drains very quickly and it is not charging","battery","battery"],
  ["My laptop is overheating and fans are loud","thermal","cooling"],
  ["My C: drive is full and I cannot save files","storage","Storage"],
  ["I forgot my Windows Hello PIN and cannot log in","login","sign-in"],
  ["My webcam camera is not working in video calls","camera","Camera"],
  ["My browser redirects to strange websites","browser","Browser"],
  ["My laptop keyboard stopped working","keyboard","Keyboard"],
  ["My OneDrive cloud files are not syncing","sync","Cloud"]
];
for(const [symptom,kind,keyword] of reports){
  test("typed report immediately produces tailored actions for "+kind,()=>{
    const session=offline.createSession(symptom);
    assert.equal(session.profile.id,kind,symptom);
    const result=offline.explain(session);
    assert.equal(result.supported,true);
    assert.match(result.hypothesis.title+" "+result.steps.join(" "),new RegExp(keyword,"i"));
    assert.ok(result.steps.length>=2);
    assert.ok(result.verification.length>=1);
    assert.ok(offline.nextQuestion(session));
  });
}
test("answers refine the report instead of gating initial solution",()=>{
  const session=offline.createSession("My Bluetooth headphones disconnect every 10 minutes");
  assert.match(offline.explain(session).hypothesis.title,/Bluetooth/i);
  offline.answer(session,"issue","drop");
  assert.match(offline.explain(session).hypothesis.title,/instability/i);
});
test("unknown reports show honest limits and safe triage, not invented causes",()=>{
  const session=offline.createSession("The control panel makes a strange sound after I press the green button.");
  assert.equal(session.profile.id,"general");
  const result=offline.explain(session);
  assert.equal(result.supported,false);
  assert.match(result.hypothesis.title,/more investigation/i);
});
test("text context is extracted as user-reported clues, not verified measurements",()=>{
  const session=offline.createSession("My laptop keeps showing a blue screen stop code 0x0000007E every 15 minutes after a driver update");
  const report=offline.explain(session);
  assert.ok(report.contextClues.some(c=>c.includes("0x0000007E")));
  assert.ok(report.contextClues.some(c=>c.includes("15 minutes")));
  assert.equal(report.verified.length,0);
});
test("original Wi-Fi behavior remains compatible",()=>{
  const session=offline.createSession("My Wi-Fi keeps disconnecting at home");
  assert.equal(session.profile.id,"wifi");
  const result=offline.explain(session);
  assert.ok(result.steps.some(s=>/router|network/i.test(s)));
  offline.answer(session,"scope","only");
  assert.equal(offline.nextQuestion(session).id,"networks");
});
