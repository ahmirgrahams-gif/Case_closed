"use strict";
const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("caseClosedDevice",Object.freeze({
  capabilities:()=>ipcRenderer.invoke("caseclosed:capabilities"),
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
