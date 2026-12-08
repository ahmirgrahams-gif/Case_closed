"use strict";
// The desktop pairing token stays in the extension's local storage. No browsing data is sent.
const BRIDGE_URL="http://127.0.0.1:47863";
const TOKEN_KEY="caseClosedDesktopPairToken";
function browserId(){
  const ua=navigator.userAgent||"";
  return /Edg\//i.test(ua)?"edge":"chrome";
}
async function request(path,body){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4500);
  try{
    const response=await fetch(BRIDGE_URL+path,{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify(body),redirect:"error",signal:controller.signal
    });
    let data;try{data=await response.json();}catch{data={error:"Invalid desktop response."};}
    if(!response.ok)throw Error(data.error||"Desktop connection refused.");
    return data;
  }finally{clearTimeout(timer);}
}
async function pair(code){
  if(!/^\d{6}$/.test(String(code||"")))throw Error("Enter the six-digit code shown in Case Closed AI.");
  const result=await request("/pair",{code:String(code),browser:browserId()});
  if(result.paired!==true||typeof result.token!=="string"||!/^[0-9a-f]{64}$/.test(result.token)){
    throw Error("Desktop did not confirm pairing.");
  }
  await chrome.storage.local.set({[TOKEN_KEY]:result.token});
  return {paired:true,connected:true};
}
async function heartbeat(){
  const data=await chrome.storage.local.get(TOKEN_KEY);
  const token=data[TOKEN_KEY];
  if(!token)return {paired:false,connected:false,message:"Not yet linked to the desktop app."};
  try{
    const res=await request("/heartbeat",{token});
    return {paired:true,connected:res.connected===true,
      message:res.connected===true?"Connected to Case Closed AI.":"Desktop did not confirm connection."};
  }catch(error){
    return {paired:true,connected:false,
      message:"Desktop not reachable. Open Case Closed AI or pair again if the token expired."};
  }
}
const CaseClosedBridge={pair,heartbeat,browserId};
