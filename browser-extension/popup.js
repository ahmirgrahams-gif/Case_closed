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
let current=null;
chrome.tabs.query({active:true,currentWindow:true}).then(tabs=>{
 try{if(tabs[0]?.url?.startsWith("http"))current=CaseClosedDomain.normalize(tabs[0].url);}catch{}
 $("#current").textContent=current||"No ordinary website selected.";$("#block-current").disabled=!current;
}).catch(()=>{$("#current").textContent="Cannot read current tab.";$("#block-current").disabled=true;});
$("#block-current").addEventListener("click",async()=>{
 if(!current||!confirm("Block "+current+" on future visits?"))return;
 try{await query("ADD",{domain:current});feedback.textContent=current+" blacklisted.";await render();}
 catch(e){feedback.textContent=e.message;}
});
render();