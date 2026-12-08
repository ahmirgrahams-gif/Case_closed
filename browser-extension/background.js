"use strict";
importScripts("domain.js","download-review.js","desktop-bridge.js");
const STORAGE="blockedDomains",ALERTS="downloadWarnings",CANCEL="autoCancelBrowserDanger";
async function state(){
  const s=await chrome.storage.local.get([STORAGE,CANCEL,ALERTS]);
  const enabled=await chrome.declarativeNetRequest.getEnabledRulesets();
  return {domains:Array.isArray(s[STORAGE])?s[STORAGE]:[],trackers:enabled.includes("trackers"),
    autoCancel:s[CANCEL]===true,alertCount:Array.isArray(s[ALERTS])?s[ALERTS].length:0};
}
async function sync(domains){
  const unique=[...new Set(domains.map(CaseClosedDomain.normalize))].slice(0,200);
  const existing=await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds:existing.map(r=>r.id),
    addRules:unique.map((d,i)=>CaseClosedDomain.rule(d,i+1000))
  });
  await chrome.storage.local.set({[STORAGE]:unique});
  return state();
}
async function handle(message){
  const s=await state();
  switch(message?.type){
    case "SHIELD_PAIR":return CaseClosedBridge.pair(message.code);
    case "SHIELD_CONNECTION":return CaseClosedBridge.heartbeat();
    case "GET":return s;
    case "ADD":return sync([...s.domains,message.domain]);
    case "REMOVE":return sync(s.domains.filter(x=>x!==CaseClosedDomain.normalize(message.domain)));
    case "TRACKERS":
      await chrome.declarativeNetRequest.updateEnabledRulesets({
        enableRulesetIds:message.enabled?["trackers"]:[],disableRulesetIds:message.enabled?[]:["trackers"]
      });return state();
    case "AUTO_CANCEL":{
      await chrome.storage.local.set({[CANCEL]:message.enabled===true});return state();
    }
    case "GET_ALERTS":{
      const o=await chrome.storage.local.get(ALERTS);
      return Array.isArray(o[ALERTS])?o[ALERTS]:[];
    }
    case "CLEAR_ALERTS":{
      await chrome.storage.local.set({[ALERTS]:[]});
      await chrome.action.setBadgeText({text:""});
      return [];
    }
    case "OPEN_ALERTS":{
      await chrome.tabs.create({url:chrome.runtime.getURL("alerts.html")});return {opened:true};
    }
    default:throw Error("Unsupported request");
  }
}
chrome.runtime.onMessage.addListener((message,_sender,reply)=>{
  handle(message).then(data=>reply({ok:true,data}))
    .catch(e=>reply({ok:false,error:e.message||"Could not perform action."}));
  return true;
});
async function reviewDownload(item){
  if(!item||!Number.isInteger(item.id))return;
  const settings=await chrome.storage.local.get([STORAGE,CANCEL,ALERTS]);
  const finding=CaseClosedDownload.assess(item,settings[STORAGE]||[]);
  if(!finding)return;
  const previous=Array.isArray(settings[ALERTS])?settings[ALERTS]:[];
  const old=previous.find(x=>x.id===item.id);
  if(old&&old.origin===finding.origin&&old.level===finding.level)return;
  // Report only source-derived findings; never run a downloaded file or open its URL.
  let canceled=false;
  if(CaseClosedDownload.shouldCancel(finding,settings[CANCEL])){
    try{await chrome.downloads.cancel(item.id);canceled=true;}
    catch(err){console.warn("Could not cancel browser download:",err);}
  }
  const entry={...finding,canceled,when:new Date().toISOString()};
  const history=[entry,...previous.filter(x=>x.id!==item.id)].slice(0,40);
  await chrome.storage.local.set({[ALERTS]:history});
  await chrome.action.setBadgeBackgroundColor({color:"#b63e46"});
  await chrome.action.setBadgeText({text:history.length>9?"9+":String(history.length)});
  if(Number.isInteger(item.tabId)&&item.tabId>=0){
    try{await chrome.tabs.sendMessage(item.tabId,{type:"CASE_CLOSED_WARNING",finding:entry});}catch{}
  }
}
chrome.downloads.onCreated.addListener(item=>{
  reviewDownload(item).catch(e=>console.warn("Download review:",e));
});
chrome.downloads.onChanged.addListener(delta=>{
  if(!delta?.danger&&!delta?.filename)return;
  chrome.downloads.search({id:delta.id}).then(items=>reviewDownload(items[0])).catch(e=>console.warn("Download update:",e));
});
chrome.alarms.onAlarm.addListener(alarm=>{
  if(alarm.name==="caseclosed-desktop-heartbeat"){
    CaseClosedBridge.heartbeat().catch(()=>{});
  }
});
chrome.runtime.onStartup.addListener(()=>{
  chrome.alarms.create("caseclosed-desktop-heartbeat",{periodInMinutes:1}).catch(()=>{});
  CaseClosedBridge.heartbeat().catch(()=>{});
});
chrome.runtime.onInstalled.addListener(async()=>{
  chrome.alarms.create("caseclosed-desktop-heartbeat",{periodInMinutes:1}).catch(()=>{});
  CaseClosedBridge.heartbeat().catch(()=>{});
  try{
    const s=await state();
    if(s.domains.length)await sync(s.domains);
    if(s.alertCount)await chrome.action.setBadgeText({text:s.alertCount>9?"9+":String(s.alertCount)});
  }catch(err){console.error("Case Closed Shield setup:",err);}
});
