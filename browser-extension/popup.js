"use strict";
const $=x=>document.querySelector(x);const feedback=$("#feedback");
async function query(type,extra={}){const r=await chrome.runtime.sendMessage({type,...extra});if(!r?.ok)throw Error(r?.error||"Rule service unavailable");return r.data;}
async function render(){
 try{
  const s=await query("GET");
  $("#trackers").checked=s.trackers;
  $("#status").textContent=s.trackers?"Tracker rules enabled":"Tracker rules paused";
  $("#auto-cancel").checked=s.autoCancel;
  $("#alert-count").textContent=s.alertCount+" download finding(s) saved locally. No download content is uploaded.";
  const list=$("#domains");list.replaceChildren();
  if(!s.domains.length){const li=document.createElement("li");li.textContent="No domains blocked yet.";list.append(li);}
  for(const d of s.domains){
   const li=document.createElement("li"),name=document.createElement("span"),btn=document.createElement("button");
   name.textContent=d;btn.textContent="Remove";
   btn.addEventListener("click",async()=>{
    try{await query("REMOVE",{domain:d});await render();}
    catch(e){feedback.textContent=e.message;}
   });li.append(name,btn);list.append(li);
  }
 }catch(e){feedback.textContent=e.message;}
}
async function checkDesktopLink(direct=false){
 const status=$("#desktop-status"),form=$("#desktop-pair-form");
 try{
  const s=direct?await CaseClosedBridge.heartbeat():await query("SHIELD_CONNECTION");
  if(s.connected){
    status.textContent="Connected to Case Closed AI desktop";
    form.hidden=true;$("#desktop-help").textContent="Verified through the local connection service. No browsing history is shared.";
  }else{
    status.textContent=s.paired?"Previously paired · desktop not reachable":"Not connected to desktop";
    form.hidden=false;
    $("#desktop-help").textContent=s.message||"Open the Windows app and generate a pairing code.";
  }
 }catch(e){status.textContent="Desktop connection unavailable";form.hidden=false;$("#desktop-help").textContent=e.message;}
}
$("#desktop-pair-form").addEventListener("submit",async event=>{
 event.preventDefault();
 const code=$("#desktop-pair-code").value.trim();
 try{
   await CaseClosedBridge.pair(code);
   $("#desktop-pair-code").value="";
   await checkDesktopLink(true);
 }catch(e){$("#desktop-status").textContent="Pairing failed: "+e.message;}
});
$("#desktop-recheck").addEventListener("click",()=>checkDesktopLink(true));
checkDesktopLink();
$("#add").addEventListener("submit",async event=>{
 event.preventDefault();try{
  await query("ADD",{domain:CaseClosedDomain.normalize($("#domain").value)});
  $("#domain").value="";feedback.textContent="Website added to blacklist.";await render();
 }catch(e){feedback.textContent=e.message;}
});
$("#trackers").addEventListener("change",async e=>{
 try{await query("TRACKERS",{enabled:e.target.checked});await render();}
 catch(error){feedback.textContent=error.message;await render();}
});
$("#auto-cancel").addEventListener("change",async e=>{
 if(e.target.checked&&!confirm("Cancel downloads flagged by the browser as dangerous or sourced from sites on your personal blacklist? No already-downloaded files will be deleted.")){
   e.target.checked=false;return;
 }
 try{await query("AUTO_CANCEL",{enabled:e.target.checked});await render();feedback.textContent="Download policy updated.";}
 catch(error){feedback.textContent=error.message;await render();}
});
$("#open-alerts").addEventListener("click",async()=>{try{await query("OPEN_ALERTS");window.close();}catch(e){feedback.textContent=e.message;}});
let current=null,currentTabId=null;
chrome.tabs.query({active:true,currentWindow:true}).then(tabs=>{
 try{if(tabs[0]?.url?.startsWith("http")){current=CaseClosedDomain.normalize(tabs[0].url);currentTabId=tabs[0].id;}}catch{}
 $("#current").textContent=current||"No ordinary website selected.";$("#block-current").disabled=!current;
}).catch(()=>{$("#current").textContent="Cannot read current tab.";$("#block-current").disabled=true;});
$("#block-current").addEventListener("click",async()=>{
 if(!current||!confirm("Block "+current+" on future visits?"))return;
 try{await query("ADD",{domain:current});feedback.textContent=current+" blacklisted.";await render();}
 catch(e){feedback.textContent=e.message;}
});
document.getElementById("inspect-trackers").addEventListener("click",async()=>{
 const target=document.getElementById("tracker-results");target.replaceChildren();
 if(!Number.isInteger(currentTabId)){target.textContent="Open a normal website tab to inspect its page elements.";return;}
 try{
  const result=await chrome.tabs.sendMessage(currentTabId,{type:"INSPECT_TRACKER_PAGE",showMascot:true});
  if(!result?.ok)throw Error(result?.error||"The page did not respond.");
  if(!result.observed.length){
   target.textContent="No references to the five included tracker domains were found in page elements. That does not mean this website performs no tracking.";
   return;
  }
  const intro=document.createElement("p");intro.textContent="Found "+result.observed.length+" known tracker-domain reference(s) on this page:";target.append(intro);
  const ul=document.createElement("ul");
  for(const item of result.observed){
   const li=document.createElement("li");
   li.textContent=item.name+" ("+item.domain+"): "+item.reason;
   ul.append(li);
  }
  target.append(ul);
 }catch(e){target.textContent="Could not inspect this page. Refresh the tab and try again. "+e.message;}
});
render();