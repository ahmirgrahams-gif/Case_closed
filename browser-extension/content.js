"use strict";
// Small, isolated browser warning. It never changes page links or content.
let activeHost=null,closeTimer=null;
const TRACKER_DOMAINS=[
 ["google-analytics.com","Google Analytics"],["doubleclick.net","DoubleClick"],
 ["hotjar.com","Hotjar"],["fullstory.com","FullStory"],["mixpanel.com","Mixpanel"]
];
function observeTrackerReferences(){
 const observed=new Map();
 for(const item of document.querySelectorAll("script[src],iframe[src],img[src],link[href]")){
  const source=item.getAttribute("src")||item.getAttribute("href");
  if(!source)continue;
  let hostname="";
  try{hostname=new URL(source,location.href).hostname.toLowerCase();}catch{continue;}
  for(const [domain,name] of TRACKER_DOMAINS){
   if(hostname===domain||hostname.endsWith("."+domain)){
    observed.set(domain,{domain,name,reason:"A page element references this known analytics/tracking domain. This is not proof the request succeeded."});
   }
  }
 }
 return Array.from(observed.values());
}
chrome.runtime.onMessage.addListener((message,_sender,respond)=>{
 if(message?.type==="INSPECT_TRACKER_PAGE"){
  try{
   const observed=observeTrackerReferences();
   if(message.showMascot===true&&observed.length)showWarning({
     name:"Page tracking clue",reason:"This page includes references to: "+observed.map(x=>x.name).join(", ")+". Some requests may already be blocked by Shield.",
     canceled:false,trackerInsight:true
   });
   respond({ok:true,observed,site:location.hostname});
  }catch(e){respond({ok:false,error:"Page inspection failed."});}
  return false;
 }
 if(message?.type==="CASE_CLOSED_WARNING"&&message.finding){
   try{showWarning(message.finding);}catch(e){console.warn("Case Closed Shield warning unavailable:",e);}
 }
 return false;
});
function showWarning(f){
 if(activeHost)activeHost.remove();
 if(closeTimer)clearTimeout(closeTimer);
 const host=document.createElement("div");host.setAttribute("data-case-closed-shield","notice");
 host.style.cssText="position:fixed;right:20px;bottom:18px;z-index:2147483647;width:min(370px,calc(100vw - 32px));pointer-events:auto";
 const shadow=host.attachShadow({mode:"closed"});
 shadow.innerHTML=`
 <style>
 *{box-sizing:border-box}
 .panel{display:flex;align-items:center;gap:14px;background:linear-gradient(145deg,#31262d,#161a20);color:#f9eee8;border:1px solid #a04a51;box-shadow:0 13px 44px #0009;border-radius:14px;padding:16px;font:13px/1.4 Segoe UI,Arial,sans-serif;animation:enter .5s ease-out both}
 .mascot{flex:0 0 62px;height:80px;position:relative;animation:hop 1.2s infinite}
 .file{position:absolute;left:7px;top:9px;width:50px;height:62px;background:linear-gradient(135deg,#e2b785,#ad784d);border:2px solid #88613e;border-radius:6px}
 .file:before{content:"";position:absolute;top:-8px;left:0;width:24px;height:9px;background:#c89a6a;border-radius:3px}
 .face{position:absolute;top:29px;left:16px;color:#362325;font-weight:900;font-size:16px;letter-spacing:7px}
 .leg{position:absolute;bottom:0;left:19px;width:5px;height:15px;background:#d29a6f;transform:rotate(14deg)}.leg.r{left:42px;transform:rotate(-14deg)}
 .copy{min-width:0;flex:1}.kicker{font:10px Consolas,monospace;color:#e8ba87;letter-spacing:.07em}.title{font-size:15px;font-weight:800;margin:4px 0}.detail{color:#e1cfc8;max-height:64px;overflow:hidden;font-size:12px}
 button{padding:8px 11px;border:1px solid #cd5057;background:#ae3b42;color:#fff;border-radius:6px;font-weight:700;cursor:pointer;font-size:11px}button.dismiss{border:0;background:none;color:#c0b2b5}
 @keyframes enter{from{transform:translateX(120%);opacity:0}to{transform:translateX(0);opacity:1}}
 @keyframes hop{50%{transform:translateY(-5px)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}
 </style>
 <div class="panel" role="alert"><div class="mascot" aria-hidden="true"><div class="file"></div><div class="face">••</div><div class="leg"></div><div class="leg r"></div></div>
 <div class="copy"><div class="kicker">CASE CLOSED SHIELD · DOWNLOAD REVIEW</div><div class="title" id="title">A download needs review</div><div class="detail" id="detail"></div>
 <div style="margin-top:10px"><button id="review">Review finding</button><button class="dismiss" id="dismiss">Dismiss</button></div></div></div>`;
 if(f.trackerInsight){
   shadow.querySelector(".kicker").textContent="CASE CLOSED SHIELD · SITE PRIVACY";
   shadow.getElementById("review").style.display="none";
   shadow.getElementById("dismiss").textContent="Got it";
 }
 shadow.getElementById("title").textContent=f.trackerInsight?"Tracker references on this page":f.canceled?"Download canceled by your Shield setting":"A download needs a closer look";
 shadow.getElementById("detail").textContent=(f.name||"Download")+": "+(f.reason||"Review in the Shield activity log.");
 shadow.getElementById("review").addEventListener("click",()=>{
   chrome.runtime.sendMessage({type:"OPEN_ALERTS"}).catch(()=>{});
   host.remove();activeHost=null;
 });
 shadow.getElementById("dismiss").addEventListener("click",()=>{host.remove();activeHost=null;});
 (document.body||document.documentElement).append(host);activeHost=host;
 closeTimer=setTimeout(()=>{host.remove();activeHost=null;},18000);
}
