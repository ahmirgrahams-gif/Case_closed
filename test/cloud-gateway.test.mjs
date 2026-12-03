import test from "node:test";
import assert from "node:assert/strict";
import worker from "../ai-service/src/index.js";
const makeRequest=(payload)=>new Request("https://caseclosed.test/investigate",{
 method:"POST",headers:{"Content-Type":"application/json"},
 body:JSON.stringify(payload)
});
test("worker reports not ready until publisher credentials and abuse guards exist",async()=>{
 const response=await worker.fetch(new Request("https://caseclosed.test/health"),{});
 assert.equal(response.status,200);
 assert.equal((await response.json()).ready,false);
});
test("worker refuses missing provider key and short or oversized prompts",async()=>{
 const noKey=await worker.fetch(makeRequest({symptom:"Windows update failed with a code"}),{});
 assert.equal(noKey.status,503);
 const env={OPENAI_API_KEY:"fake",REQUEST_LIMIT:{limit:async()=>({success:true})},
  DAILY_USAGE:{get:async()=>null,put:async()=>{}}};
 const short=await worker.fetch(makeRequest({symptom:"bad"}),env);
 assert.equal(short.status,400);
 const huge=await worker.fetch(makeRequest({symptom:"a".repeat(13000)}),env);
 assert.equal(huge.status,413);
});
test("worker calls model server-side and responds with bounded, structured guidance",async()=>{
 const old=globalThis.fetch;let body=null,headers=null;
 globalThis.fetch=async(_url,options)=>{
  body=JSON.parse(options.body);headers=options.headers;
  return new Response(JSON.stringify({output:[{content:[{type:"output_text",text:JSON.stringify({
   summary:"This issue may be a wireless adapter problem.",
   likely_cause:"Possible Wi-Fi adapter problem",why:"Other devices remain connected",
   confidence:"moderate",steps:["Check your adapter settings"],verification:["Test longer than usual interval"],
   question:"Does it happen on more than one network?",options:["Yes","No"]
  })}]}]}),{status:200,headers:{"Content-Type":"application/json"}});
 };
 try{
  const env={OPENAI_API_KEY:"fake-provider-secret",REQUEST_LIMIT:{limit:async()=>({success:true})},
   DAILY_USAGE:{get:async()=>null,put:async()=>{}}};
  const response=await worker.fetch(makeRequest({symptom:"My Wi-Fi disconnects every ten minutes"}),env);
  assert.equal(response.status,200);
  const output=await response.json();
  assert.equal(output.mode,"live");
  assert.match(output.likely_cause,/Wi-Fi/);
  assert.equal(body.store,false);
  assert.equal(body.text.format.type,"json_schema");
  assert.ok(headers.Authorization.includes("fake-provider-secret"));
  assert.equal(JSON.stringify(output).includes("fake-provider-secret"),false);
 }finally{globalThis.fetch=old;}
});
test("worker blocks requests when published rate limit is exceeded",async()=>{
 const env={OPENAI_API_KEY:"fake",REQUEST_LIMIT:{limit:async()=>({success:false})},
  DAILY_USAGE:{get:async()=>null,put:async()=>{}}};
 const response=await worker.fetch(makeRequest({symptom:"My computer randomly restarts every day"}),env);
 assert.equal(response.status,429);
});
