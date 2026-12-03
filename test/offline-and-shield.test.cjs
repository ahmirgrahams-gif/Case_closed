"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const engine=require("../src/offline-investigator.js");
const domain=require("../browser-extension/domain.js");
test("Wi-Fi and suspicious-file symptoms are classified independently",()=>{
 assert.equal(engine.detect("My Wi-Fi disconnects every ten minutes").id,"wifi");
 assert.equal(engine.detect("I found a suspicious file on my laptop").id,"security");
});
test("questions adapt to actual prior answers",()=>{
 const s=engine.createSession("My Wi-Fi keeps disconnecting every ten minutes.");
 const first=engine.nextQuestion(s);assert.equal(first.id,"scope");
 engine.answer(s,"scope","only");
 assert.equal(engine.nextQuestion(s).id,"networks");
 engine.answer(s,"networks","all");
 assert.equal(engine.nextQuestion(s),null);
 const result=engine.explain(s);
 assert.match(result.hypothesis.title,/adapter|driver/i);
 assert.ok(result.verification.some(x=>/network/i.test(x)));
});
test("guided investigation retains labeled OS evidence without declaring causation",()=>{
 const s=engine.createSession("My computer is very slow after a Windows update.",[{title:"Disk C:",status:"attention",summary:"4% free",source:"OS storage"}]);
 assert.equal(s.evidence.length,1);
 engine.answer(s,"when","always");engine.answer(s,"change","update");
 const result=engine.explain(s);
 assert.equal(result.verified.length,1);
 assert.match(result.summary,/real device-check/i);
});
test("short or empty symptoms are rejected",()=>{
 assert.throws(()=>engine.createSession("bad"),/at least 10/);
});
test("blacklist normalizes hostnames and rejects loopback",()=>{
 assert.equal(domain.normalize("https://www.example.com/page?x=1"),"www.example.com");
 assert.throws(()=>domain.normalize("localhost"));
 assert.throws(()=>domain.normalize("127.0.0.1"));
 assert.equal(domain.rule("example.com",1000).condition.resourceTypes[0],"main_frame");
});
