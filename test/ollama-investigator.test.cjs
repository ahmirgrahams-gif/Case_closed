"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {ReadableStream}=require("node:stream/web");
const {createClient,validateModel,getInstalled}=require("../desktop/ollama-investigator.cjs");
const BASE="http://127.0.0.1:11434";
function payload(){
 return {model:"qwen3.5:4b",symptom:"My Windows laptop disconnects from Wi-Fi every five minutes.",
  answers:[{question:"Do other devices work?",answer:"Yes"}],
  evidence:[{title:"Network status",status:"attention",summary:"Wi-Fi disconnects",source:"Windows diagnostics"}]};
}
test("Qwen3.5 model selection is restricted to published local tags",()=>{
 assert.equal(validateModel("qwen3.5:4b"),"qwen3.5:4b");
 assert.equal(validateModel("qwen3.5:9b"),"qwen3.5:9b");
 assert.throws(()=>validateModel("some-other-model"),/supported/);
 assert.deepEqual(getInstalled({models:[{name:"qwen3.5:4b"},{model:"qwen3.5:9b"},{name:"llama3"}]}),
  ["qwen3.5:4b","qwen3.5:9b"]);
});
test("local Ollama check identifies installed models and only contacts loopback",async()=>{
 const client=createClient(async url=>{
  assert.equal(url,BASE+"/api/tags");
  return new Response(JSON.stringify({models:[{name:"qwen3.5:4b"}]}),{status:200});
 });
 const status=await client.status();
 assert.equal(status.running,true);
 assert.deepEqual(status.installed,["qwen3.5:4b"]);
});
test("unavailable Ollama gives explicit running false without throwing or contacting cloud",async()=>{
 const client=createClient(async()=>{throw Error("ECONNREFUSED");});
 const status=await client.status();
 assert.equal(status.running,false);
 assert.match(status.message,/not running/i);
});
test("a typed issue is sent to Qwen3.5 with restricted JSON schema and no code execution",async()=>{
 let chatBody;
 const client=createClient(async(url,init)=>{
  assert.equal(url,BASE+"/api/chat");
  chatBody=JSON.parse(init.body);
  return new Response(JSON.stringify({message:{content:JSON.stringify({
   summary:"The PC may have an unstable Wi-Fi driver.",
   likely_cause:"Possible Wi-Fi driver or adapter issue",
   why:"The user reported other devices remain connected.",
   confidence:"moderate",steps:["Check official network adapter driver settings."],
   verification:["Retest for longer than the usual five-minute interval."],
   question:"Does it fail on another Wi-Fi network?",options:["Yes","No"]
  })}}),{status:200});
 });
 const result=await client.investigate(payload());
 assert.equal(result.mode,"local");
 assert.equal(result.model,"qwen3.5:4b");
 assert.match(result.likely_cause,/Wi-Fi/);
 assert.equal(chatBody.model,"qwen3.5:4b");
 assert.equal(chatBody.stream,false);
 assert.equal(chatBody.format.type,"object");
 assert.equal(chatBody.messages[1].role,"user");
 assert.match(chatBody.messages[1].content,/five minutes/);
 assert.equal(chatBody.tools,undefined);
});
test("download is user-initiated and progress uses Ollama's local pull API",async()=>{
 const encoder=new TextEncoder();
 let requested;
 const client=createClient(async(url,init)=>{
  assert.equal(url,BASE+"/api/pull");
  requested=JSON.parse(init.body);
  return new Response(new ReadableStream({start(controller){
   controller.enqueue(encoder.encode('{"status":"downloading","total":100,"completed":34}\n'));
   controller.enqueue(encoder.encode('{"status":"success"}\n'));
   controller.close();
  }}),{status:200});
 });
 const progress=[];
 const result=await client.pull("qwen3.5:4b",step=>progress.push(step));
 assert.equal(requested.model,"qwen3.5:4b");
 assert.equal(result.installed,true);
 assert.equal(progress[0].percent,34);
 assert.equal(progress[1].status,"success");
});
test("invalid model output fails closed instead of fabricating a diagnosis",async()=>{
 const client=createClient(async()=>new Response(JSON.stringify({message:{content:"not JSON"}}),{status:200}));
 await assert.rejects(()=>client.investigate(payload()),/unstructured/);
});
test("empty typed issues are rejected without asking Ollama to run a model",async()=>{
 const client=createClient(async()=>{throw Error("Should not contact Ollama");});
 await assert.rejects(()=>client.investigate({model:"qwen3.5:4b",symptom:"hi"}),/at least 10 characters/);
});
