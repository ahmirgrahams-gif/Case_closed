"use strict";
const {URL}=require("node:url");
const config=require("./service-url.json");
function endpoint(){
 const source=(process.env.CASE_CLOSED_AI_URL||config.url||"").trim();
 if(!source)return null;
 let parsed;
 try{parsed=new URL(source);}catch{return null;}
 if(parsed.protocol!=="https:"||parsed.username||parsed.password||parsed.search||parsed.hash)return null;
 if(!/^[a-z0-9.-]+$/i.test(parsed.hostname))return null;
 return parsed.origin;
}
function status(){return {configured:!!endpoint(),mode:endpoint()?"cloud":"offline",privacy:"Cloud mode submits the description and selected evidence only when you opt in."};}
async function withTimeout(url,options={},ms=35000){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);
 try{return await fetch(url,{...options,signal:controller.signal,redirect:"error"});}
 finally{clearTimeout(timer);}
}
async function health(){
 const base=endpoint();
 if(!base)return {configured:false,available:false,message:"Live AI has not been connected by the publisher; offline investigations still work."};
 try{
  const res=await withTimeout(base+"/health",{headers:{"Accept":"application/json"}},6000);
  if(!res.ok)return {configured:true,available:false,message:"The live investigator is unavailable. Offline mode still works."};
  const info=await res.json();
  return {configured:true,available:info.ready===true,message:info.ready===true?"Live investigator is online.":"The service is not ready; offline mode still works."};
 }catch{return {configured:true,available:false,message:"The live investigator could not be reached. Offline mode still works."};}
}
function cleanString(x,n=1400){return typeof x==="string"?x.slice(0,n):"";}
function normalize(result){
 if(!result||result.mode!=="live"||typeof result.summary!=="string")throw Error("Unrecognized live analysis result.");
 const strings=(xs,maxCount,maxLength)=>Array.isArray(xs)?xs.slice(0,maxCount).map(x=>cleanString(x,maxLength)).filter(Boolean):[];
 return {mode:"live",summary:cleanString(result.summary,1000),likely_cause:cleanString(result.likely_cause,200),
  why:cleanString(result.why,1100),confidence:["low","moderate","high"].includes(result.confidence)?result.confidence:"low",
  steps:strings(result.steps,7,500),verification:strings(result.verification,5,350),
  question:cleanString(result.question,350),options:strings(result.options,4,160)};
}
async function investigate(payload){
 const base=endpoint();
 if(!base)throw Error("Live AI is not configured. You can use offline investigation.");
 const symptom=cleanString(payload?.symptom,1400).trim();
 if(symptom.length<10)throw Error("Explain what happened in at least 10 characters.");
 const {enforceScope,validateScopeOutput,SCOPE_MESSAGE}=await import("../src/support-scope.mjs");
 enforceScope(symptom);
 if(payload?.consent!==true)throw Error("You must approve sending this specific case to the online investigator.");
 const answers=Array.isArray(payload.answers)?payload.answers.slice(-8).map(x=>({question:cleanString(x.question,250),answer:cleanString(x.answer,300)})):[];
 const evidence=Array.isArray(payload.evidence)?payload.evidence.slice(0,8).map(x=>({
  title:cleanString(x.title,120),status:cleanString(x.status,30),summary:cleanString(x.summary,220),source:cleanString(x.source,100)
 })):[];
 const res=await withTimeout(base+"/investigate",{method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({symptom,answers,evidence})},35000);
 if(!res.ok){
  if(res.status===429)throw Error("Live AI is temporarily rate limited. Continue with offline steps.");
  if(res.status===503)throw Error("Live AI is not configured or ready on the server. Continue offline.");
  throw Error("Could not reach the live AI service ("+res.status+"). Continue offline.");
 }
 const answer=await res.json();
 if(!validateScopeOutput(answer))throw new Error(SCOPE_MESSAGE);
 return normalize(answer);
}
module.exports={endpoint,status,health,investigate,normalize};
