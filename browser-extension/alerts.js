"use strict";
const list=document.getElementById("list"),feedback=document.getElementById("feedback");
async function send(type){
 const res=await chrome.runtime.sendMessage({type});
 if(!res?.ok)throw Error(res?.error||"Shield service unavailable");
 return res.data;
}
async function refresh(){
 try{
  const alerts=await send("GET_ALERTS");list.replaceChildren();
  if(!alerts.length){list.textContent="No download warnings have been recorded. This does not guarantee every download is safe.";return;}
  for(const item of alerts){
   const box=document.createElement("article");box.className="finding";
   const title=document.createElement("strong");title.textContent=item.name||"Download";
   const source=document.createElement("div");source.className="muted";
   source.textContent=(item.origin||"Review")+" · "+(item.source||"Unknown source")+" · "+(item.when?new Date(item.when).toLocaleString():"time unavailable");
   const details=document.createElement("p");details.textContent=item.reason||"No explanation available.";
   const extra=document.createElement("p");extra.className="small";
   extra.textContent="Website: "+(item.domain||"not available")+
     " · Browser status: "+(item.browserDanger||"not flagged")+
     (item.canceled?" · Download canceled following your opt-in rule":"");
   box.append(title,source,details,extra);list.append(box);
  }
 }catch(e){feedback.textContent=e.message;}
}
document.getElementById("clear").addEventListener("click",async()=>{
 if(!confirm("Clear locally saved download findings? This does not change downloaded files."))return;
 try{await send("CLEAR_ALERTS");await refresh();feedback.textContent="Alert history cleared.";}
 catch(e){feedback.textContent=e.message;}
});
document.getElementById("downloads").addEventListener("click",async()=>{
 try{await chrome.tabs.create({url:"chrome://downloads/"});}catch(e){feedback.textContent="Open Downloads from your browser menu.";}
});
refresh();
