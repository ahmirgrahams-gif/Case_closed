"use strict";
// Explicit, one-time desktop/extension pairing. No browsing history or file data crosses this bridge.
const http=require("node:http");
const crypto=require("node:crypto");
const HOST="127.0.0.1",PORT=47863;
const EXTENSION_ORIGIN=/^chrome-extension:\/\/[a-p]{32}$/;
const TTL_MS=135000;
function createBridge({port=PORT,now=()=>Date.now(),randomBytes=crypto.randomBytes,loadPairings=null,savePairings=null}={}){
  let server=null,paired=new Map(),code=null,expiry=0,failures=0,blockedUntil=0;
  function json(res,status,payload,origin){
    res.statusCode=status;
    if(origin)res.setHeader("Access-Control-Allow-Origin",origin);
    res.setHeader("Cache-Control","no-store");
    res.setHeader("Content-Type","application/json; charset=utf-8");
    res.end(JSON.stringify(payload));
  }
  async function handler(req,res){
    const origin=req.headers.origin||"";
    if(!EXTENSION_ORIGIN.test(origin)){
      json(res,403,{error:"Extension origin required."});return;
    }
    if(req.method==="OPTIONS"){
      res.writeHead(204,{"Access-Control-Allow-Origin":origin,
        "Access-Control-Allow-Methods":"POST, OPTIONS",
        "Access-Control-Allow-Headers":"Content-Type",
        "Access-Control-Max-Age":"600","Vary":"Origin"});res.end();return;
    }
    if(req.method!=="POST"||!["/pair","/heartbeat"].includes(req.url)){
      json(res,404,{error:"Unknown endpoint."},origin);return;
    }
    let buffer="";
    try{
      for await(const part of req){
        buffer+=part.toString("utf8");
        if(buffer.length>2048)throw Error("Too much data");
      }
    }catch{json(res,413,{error:"Invalid request size."},origin);return;}
    let body;try{body=JSON.parse(buffer);}catch{json(res,400,{error:"Invalid JSON."},origin);return;}
    const extensionId=origin.slice("chrome-extension://".length);
    if(req.url==="/pair"){
      if(now()<blockedUntil){json(res,429,{error:"Pairing attempts temporarily limited."},origin);return;}
      if(!code||now()>expiry||!body||typeof body.code!=="string"||
        !/^\d{6}$/.test(body.code)||!crypto.timingSafeEqual(
          Buffer.from(body.code),Buffer.from(String(code))
        )){
        failures++;
        if(failures>=5){blockedUntil=now()+60000;failures=0;}
        json(res,401,{error:"Incorrect or expired pairing code."},origin);return;
      }
      const browser=body.browser==="edge"?"edge":body.browser==="chrome"?"chrome":"unknown";
      const token=randomBytes(32).toString("hex");
      paired.set(extensionId,{token,browser,lastSeen:now()});
      try{
        if(savePairings)await savePairings([...paired].map(([id,p])=>({extensionId:id,token:p.token,browser:p.browser})));
      }catch{
        paired.delete(extensionId);
        json(res,503,{error:"Could not safely save pairing. Please retry."},origin);return;
      }
      code=null;expiry=0;failures=0;
      json(res,200,{paired:true,token},origin);return;
    }
    const pair=paired.get(extensionId);
    if(!pair||typeof body?.token!=="string"||body.token.length!==64||
       !crypto.timingSafeEqual(Buffer.from(body.token),Buffer.from(pair.token))){
      json(res,401,{error:"Not paired. Enter the desktop pairing code."},origin);return;
    }
    pair.lastSeen=now();
    json(res,200,{connected:true},origin);
  }
  async function start(){
    if(server)return;
    if(loadPairings){
      const entries=await loadPairings();
      for(const p of Array.isArray(entries)?entries:[]){
        if(typeof p.extensionId==="string"&&/^[a-p]{32}$/.test(p.extensionId)&&
           typeof p.token==="string"&&/^[0-9a-f]{64}$/.test(p.token)){
          paired.set(p.extensionId,{token:p.token,browser:p.browser==="edge"?"edge":p.browser==="chrome"?"chrome":"unknown",lastSeen:0});
        }
      }
    }
    const s=http.createServer((req,res)=>{handler(req,res).catch(()=>{if(!res.writableEnded)json(res,500,{error:"Bridge error."});});});
    s.requestTimeout=5000;s.headersTimeout=6000;
    try{await new Promise((resolve,reject)=>{s.once("error",reject);s.listen(port,HOST,()=>{s.removeListener("error",reject);resolve();});});}
    catch(e){s.close();throw e;}
    server=s;
    return {port:s.address().port};
  }
  async function stop(){
    const old=server;server=null;
    if(old)await new Promise(resolve=>old.close(()=>resolve()));
  }
  function newCode(){
    if(!server)throw Error("The local connection service is unavailable. Restart Case Closed AI.");
    code=String(crypto.randomInt(100000,1000000));
    expiry=now()+5*60*1000;failures=0;blockedUntil=0;
    return {code,expiresAt:new Date(expiry).toISOString()};
  }
  function status(){
    return {available:!!server,port:server?.address()?.port||PORT,
      paired:[...paired].map(([extensionId,p])=>({
        extensionId,browser:p.browser,connected:now()-p.lastSeen<TTL_MS,
        lastSeen:new Date(p.lastSeen).toISOString()
      })),codeExpiresAt:code&&now()<expiry?new Date(expiry).toISOString():null};
  }
  return {start,stop,newCode,status};
}
module.exports={createBridge,HOST,PORT};
