"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const investigator=require("../src/offline-investigator.js");
const domain=require("../browser-extension/domain.js");
test("typed Wi-Fi symptom is classified and asks the relevant next question",()=>{
 const s=investigator.createSession("My Wi-Fi disconnects randomly and only my laptop has this problem");
 assert.equal(s.profile.id,"wifi");
 assert.match(investigator.nextQuestion(s).text,/other devices/);
 investigator.answer(s,"scope","only");
 assert.match(investigator.nextQuestion(s).text,/another Wi-Fi network/);
 investigator.answer(s,"networks","all");
 const plan=investigator.explain(s);
 assert.match(plan.hypothesis.title,/adapter or driver/);
 assert.ok(plan.verification.length>0);
});
test("security report is not presented as confirmed malware",()=>{
 const s=investigator.createSession("I found a suspicious file that might be a virus");
 investigator.answer(s,"source","unknown");
 investigator.answer(s,"action","unknown");
 const plan=investigator.explain(s);
 assert.match(plan.hypothesis.reason,/not establish malware/);
});
test("starter problems have readable text and a no-key path",()=>{
 assert.ok(investigator.starters.length>=5);
 for(const item of investigator.starters){assert.ok(item.text.length>=10);assert.ok(investigator.createSession(item.text).profile.id);}
});
test("browser shield normalizes domains, rejects local and malformed addresses",()=>{
 assert.equal(domain.normalize("https://Example.com/some-path"),"example.com");
 assert.throws(()=>domain.normalize("localhost"));
 assert.throws(()=>domain.normalize("http://127.0.0.1"));
 assert.deepEqual(domain.rule("example.com",1001).condition.resourceTypes,["main_frame"]);
});