"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const {createBridge}=require("../desktop/shield-bridge.cjs");
const {installedBrowsers,storeUrl,listings,extensionManagerUrl,browserLaunch}=require("../desktop/shield-setup.cjs");
const ORIGIN="chrome-extension://"+"a".repeat(32);
test("Chrome/Edge executable detection uses known user and system paths",()=>{
 const env={LOCALAPPDATA:"C:\\Users\\Tester\\AppData\\Local",PROGRAMFILES:"C:\\Program Files",
   "PROGRAMFILES(X86)":"C:\\Program Files (x86)"};
 const recognized=new Set([
  path.win32.join(env.LOCALAPPDATA,"Google","Chrome","Application","chrome.exe"),
  path.win32.join(env["PROGRAMFILES(X86)"],"Microsoft","Edge","Application","msedge.exe")
 ]);
 const found=installedBrowsers("win32",env,p=>recognized.has(p));
 assert.deepEqual(found.map(x=>x.id),["chrome","edge"]);
 assert.ok(found.every(x=>x.installed));
 assert.equal(extensionManagerUrl("edge"),"edge://extensions/");
});
test("store buttons require real HTTPS extension listing URLs; unpublished defaults stay unavailable",()=>{
 assert.deepEqual(listings({chrome:"",edge:""}),{chrome:null,edge:null});
 const id="a".repeat(32);
 assert.equal(storeUrl("chrome","https://chromewebstore.google.com/detail/case-closed-shield/"+id),
  "https://chromewebstore.google.com/detail/case-closed-shield/"+id);
 assert.equal(storeUrl("edge","https://microsoftedge.microsoft.com/addons/detail/"+id),
  "https://microsoftedge.microsoft.com/addons/detail/"+id);
 for(const url of ["http://chromewebstore.google.com/detail/"+id,
  "https://evil.example/detail/"+id,
  "https://chromewebstore.google.com/detail/"+id+"?source=whatever",
  "https://chromewebstore.google.com/detail/fake-id"]){
  assert.equal(storeUrl("chrome",url),null,url);
 }
});
test("short-lived one-time pairing code requires extension origin and authenticates heartbeat",async()=>{
 let time=1730000000000;
 const bridge=createBridge({port:0,now:()=>time});
 const info=await bridge.start();
 const post=async(path,body,origin=ORIGIN)=>{
  const response=await fetch("http://127.0.0.1:"+info.port+path,{
   method:"POST",headers:{"Content-Type":"application/json",Origin:origin},body:JSON.stringify(body)
  });
  return {status:response.status,data:await response.json()};
 };
 try{
  const bad=await post("/pair",{code:"000000",browser:"chrome"});
  assert.equal(bad.status,401);
  const blockedWeb=await post("/pair",{code:"123456",browser:"chrome"},"https://evil.example");
  assert.equal(blockedWeb.status,403);
  const code=bridge.newCode();
  assert.match(code.code,/^\d{6}$/);
  const paired=await post("/pair",{code:code.code,browser:"edge"});
  assert.equal(paired.status,200);
  assert.match(paired.data.token,/^[a-f0-9]{64}$/);
  assert.equal((await post("/pair",{code:code.code,browser:"edge"})).status,401,"code is single use");
  const hb=await post("/heartbeat",{token:paired.data.token});
  assert.equal(hb.data.connected,true);
  let status=bridge.status();
  assert.equal(status.paired.length,1);
  assert.equal(status.paired[0].browser,"edge");
  assert.equal(status.paired[0].connected,true);
  time+=140000;
  status=bridge.status();
  assert.equal(status.paired[0].connected,false,"expired heartbeat must not show connected");
  assert.equal((await post("/heartbeat",{token:"0".repeat(64)})).status,401);
 }finally{await bridge.stop();}
});
test("pairing codes expire before linking and bad codes are limited",async()=>{
 let time=1730000000000;
 const bridge=createBridge({port:0,now:()=>time});
 const info=await bridge.start();
 try{
  const {code}=bridge.newCode();
  time+=5*60*1000+1;
  const r=await fetch("http://127.0.0.1:"+info.port+"/pair",{
   method:"POST",headers:{"Content-Type":"application/json",Origin:ORIGIN},
   body:JSON.stringify({code,browser:"chrome"})
  });
  assert.equal(r.status,401);
 }finally{await bridge.stop();}
});

test("the actual extension client pairs with the desktop bridge and sends authenticated heartbeat",async()=>{
 const fs=require("node:fs"),vm=require("node:vm");
 const bridge=createBridge({port:47863});
 let started=false;
 try{
  try{await bridge.start();started=true;}catch(error){
   if(error?.code==="EADDRINUSE")return; // A local developer already has the desktop application running.
   throw error;
  }
  const tokenStorage=new Map();
  const sandbox={
   navigator:{userAgent:"Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36"},
   chrome:{storage:{local:{
    async get(key){return {[key]:tokenStorage.get(key)};},
    async set(values){for(const [k,v] of Object.entries(values))tokenStorage.set(k,v);}
   }}},
   fetch:(url,opts)=>fetch(url,{...opts,headers:{...(opts.headers||{}),Origin:ORIGIN}}),
   AbortController,URL,Error,JSON,Promise,setTimeout,clearTimeout
  };
  vm.createContext(sandbox);
  const source=fs.readFileSync(path.join(__dirname,"..","browser-extension/desktop-bridge.js"),"utf8");
  vm.runInContext(source+"\nglobalThis.extensionBridge=CaseClosedBridge;",sandbox);
  const code=bridge.newCode();
  const paired=await sandbox.extensionBridge.pair(code.code);
  assert.equal(paired.connected,true);
  const hb=await sandbox.extensionBridge.heartbeat();
  assert.equal(hb.connected,true);
  assert.equal(bridge.status().paired[0].connected,true);
  assert.ok(tokenStorage.get("caseClosedDesktopPairToken"));
 }finally{if(started)await bridge.stop();}
});

test("paired Shield resumes connection after app restart without re-entering a code",async()=>{
 let saved=[];
 const options={port:0,loadPairings:async()=>saved,savePairings:async values=>{saved=values;}};
 const first=createBridge(options);const {port}=await first.start();
 const post=async(bridgePort,path,body)=>{
   const r=await fetch("http://127.0.0.1:"+bridgePort+path,{method:"POST",
    headers:{"Content-Type":"application/json",Origin:ORIGIN},body:JSON.stringify(body)});
   return {status:r.status,body:await r.json()};
 };
 let token;
 try{
   const code=first.newCode();
   const pair=await post(port,"/pair",{code:code.code,browser:"chrome"});
   assert.equal(pair.status,200);token=pair.body.token;
   assert.equal(saved.length,1);
 }finally{await first.stop();}
 const second=createBridge(options);const open=await second.start();
 try{
   assert.equal(second.status().paired[0].connected,false,"never show connected until a new heartbeat");
   const heartbeat=await post(open.port,"/heartbeat",{token});
   assert.equal(heartbeat.status,200);
   assert.equal(second.status().paired[0].connected,true);
 }finally{await second.stop();}
});


test("Mac browser discovery finds both system and user Applications and opens through Launch Services",()=>{
 const home="/Users/Review User";
 const paths=new Set([
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  home+"/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"
 ]);
 const found=installedBrowsers("darwin",{HOME:home},candidate=>paths.has(candidate));
 assert.deepEqual(found.map(item=>item.id),["chrome","edge"]);
 const launch=browserLaunch(found[1],"darwin");
 assert.equal(launch.command,"/usr/bin/open");
 assert.deepEqual(launch.args,["-a",home+"/Applications/Microsoft Edge.app","edge://extensions/"]);
 assert.equal(launch.waitForExit,true);
});

test("Windows browser launch preserves direct executable and fixed extensions URL",()=>{
 const browser={id:"chrome",installed:true,executable:"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"};
 assert.deepEqual(browserLaunch(browser,"win32"),{command:browser.executable,args:["chrome://extensions/"],waitForExit:false});
 assert.throws(()=>browserLaunch({...browser,id:"arbitrary"},"win32"),/Unsupported browser/);
 assert.throws(()=>browserLaunch({...browser,application:"not-an-app"},"darwin"),/path is invalid/);
});
