"use strict";
const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("caseClosedDevice",Object.freeze({
  capabilities:()=>ipcRenderer.invoke("caseclosed:capabilities"),
  companionAction:action=>ipcRenderer.invoke("caseclosed:companion-action",action),
  shieldSetupStatus:()=>ipcRenderer.invoke("caseclosed:shield-setup-status"),
  shieldNewCode:()=>ipcRenderer.invoke("caseclosed:shield-pair-code"),
  shieldOpenManager:browser=>ipcRenderer.invoke("caseclosed:shield-open-manager",browser),
  shieldOpenStore:browser=>ipcRenderer.invoke("caseclosed:shield-open-store",browser),
  localStatus:()=>ipcRenderer.invoke("caseclosed:ollama-status"),
  localInvestigate:payload=>ipcRenderer.invoke("caseclosed:ollama-investigate",payload),
  localPull:model=>ipcRenderer.invoke("caseclosed:ollama-pull",model),
  openOllamaDownload:()=>ipcRenderer.invoke("caseclosed:ollama-install-help"),
  onLocalProgress:callback=>{
    const handler=(_event,data)=>callback(data);
    ipcRenderer.on("caseclosed:ollama-progress",handler);
    return ()=>ipcRenderer.removeListener("caseclosed:ollama-progress",handler);
  },
  cloudStatus:()=>ipcRenderer.invoke("caseclosed:cloud-status"),
  cloudInvestigate:payload=>ipcRenderer.invoke("caseclosed:cloud-investigate",payload),
  scan:options=>ipcRenderer.invoke("caseclosed:scan",{internet:options?.internet===true}),
  requestDefenderQuickScan:()=>ipcRenderer.invoke("caseclosed:defender"),
  monitorStatus:()=>ipcRenderer.invoke("caseclosed:monitor-status"),
  monitorNow:()=>ipcRenderer.invoke("caseclosed:monitor-now"),
  monitorSettings:options=>ipcRenderer.invoke("caseclosed:monitor-settings",options),
  defenderHistory:()=>ipcRenderer.invoke("caseclosed:history"),
  inspectFile:()=>ipcRenderer.invoke("caseclosed:file-inspect"),
  recycleFile:()=>ipcRenderer.invoke("caseclosed:file-recycle"),
  holdFile:()=>ipcRenderer.invoke("caseclosed:vault-hold"),
  listHeldFiles:()=>ipcRenderer.invoke("caseclosed:vault-list"),
  restoreHeldFile:id=>ipcRenderer.invoke("caseclosed:vault-restore",id),
  onShowPage:callback=>ipcRenderer.on("caseclosed:show-page",(_event,page)=>callback(page))
}));
