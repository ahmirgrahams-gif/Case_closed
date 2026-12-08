"use strict";
const fs=require("node:fs");
const path=require("node:path");

const STORE_FILE=path.join(__dirname,"shield-stores.json");
function installedBrowsers(platform=process.platform,env=process.env,exists=fs.existsSync){
  const entries=[];
  const push=(id,label,candidates)=>{
    const executable=candidates.filter(Boolean).find(p=>exists(p));
    if(executable)entries.push({id,label,installed:true,executable});
  };
  if(platform==="win32"){
    push("chrome","Google Chrome",[
      env.LOCALAPPDATA&&path.join(env.LOCALAPPDATA,"Google","Chrome","Application","chrome.exe"),
      env.PROGRAMFILES&&path.join(env.PROGRAMFILES,"Google","Chrome","Application","chrome.exe"),
      env["PROGRAMFILES(X86)"]&&path.join(env["PROGRAMFILES(X86)"],"Google","Chrome","Application","chrome.exe")
    ]);
    push("edge","Microsoft Edge",[
      env["PROGRAMFILES(X86)"]&&path.join(env["PROGRAMFILES(X86)"],"Microsoft","Edge","Application","msedge.exe"),
      env.PROGRAMFILES&&path.join(env.PROGRAMFILES,"Microsoft","Edge","Application","msedge.exe"),
      env.LOCALAPPDATA&&path.join(env.LOCALAPPDATA,"Microsoft","Edge","Application","msedge.exe")
    ]);
  }else if(platform==="darwin"){
    push("chrome","Google Chrome",["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]);
    push("edge","Microsoft Edge",["/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"]);
  }else if(platform==="linux"){
    for(const [id,label,names] of [["chrome","Google Chrome",["google-chrome","google-chrome-stable"]],["edge","Microsoft Edge",["microsoft-edge","microsoft-edge-stable"]]]){
      const paths=(env.PATH||"").split(path.delimiter).flatMap(dir=>names.map(x=>path.join(dir,x)));
      push(id,label,paths);
    }
  }
  return entries;
}
function storeUrl(browser,raw){
  if(typeof raw!=="string"||!raw.trim())return null;
  let url;try{url=new URL(raw);}catch{return null;}
  if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash)return null;
  const id="[a-p]{32}",p=url.pathname;
  if(browser==="chrome"&&url.hostname==="chromewebstore.google.com"&&new RegExp("^/detail/(?:[a-z0-9-]+/)?"+id+"/?$").test(p))return url.href;
  if(browser==="edge"&&["microsoftedge.microsoft.com","edge.microsoft.com"].includes(url.hostname)&&new RegExp("^/addons/detail/(?:[a-z0-9-]+/)?"+id+"/?$").test(p))return url.href;
  return null;
}
function listings(raw){
  const source=raw||JSON.parse(fs.readFileSync(STORE_FILE,"utf8"));
  return {chrome:storeUrl("chrome",source.chrome),edge:storeUrl("edge",source.edge)};
}
function extensionManagerUrl(browser){
  if(browser==="chrome")return "chrome://extensions/";
  if(browser==="edge")return "edge://extensions/";
  throw Error("Unsupported browser.");
}
module.exports={installedBrowsers,storeUrl,listings,extensionManagerUrl};
