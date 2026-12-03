"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const client=require("../desktop/cloud-investigator.cjs");
test("hosted AI is explicitly unavailable when publisher has not configured an endpoint",()=>{
 const old=process.env.CASE_CLOSED_AI_URL;
 try{
  process.env.CASE_CLOSED_AI_URL="";
  const result=client.status();
  assert.equal(result.configured,false);
  assert.equal(result.mode,"offline");
 }finally{
  if(old===undefined)delete process.env.CASE_CLOSED_AI_URL;else process.env.CASE_CLOSED_AI_URL=old;
 }
});
test("cloud result validation never authorizes system actions",()=>{
 const result=client.normalize({mode:"live",summary:"The app is crashing.",likely_cause:"Application bug",
   why:"It fails every time",confidence:"moderate",steps:["Open Reliability Monitor"],
   verification:["Retry the same steps"],question:"Did it start after an update?",options:["Yes","No"],
   execute:"powershell.exe -EncodedCommand ..."});
 assert.equal(result.mode,"live");
 assert.equal(Object.hasOwn(result,"execute"),false);
 assert.deepEqual(result.options,["Yes","No"]);
});
test("unrecognized live payloads fail closed",()=>{
 assert.throws(()=>client.normalize({mode:"offline"}),/Unrecognized/);
 assert.throws(()=>client.normalize(null),/Unrecognized/);
});
