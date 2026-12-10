"use strict";
const {app,BrowserWindow,ipcMain,Tray,Menu,screen,Notification,safeStorage,nativeImage}=require("electron");
const path=require("node:path");
const fs=require("node:fs");
const fsAsync=require("node:fs/promises");
const diagnostics=require("./diagnostics.cjs");
const nativePlatform=require("./platform-native.cjs");
const cloudAI=require("./cloud-investigator.cjs");
const ollama=require("./ollama-investigator.cjs");
const {defenderHistory}=require("./defender-history.cjs");
const fileReview=require("./file-review.cjs");
const reviewVault=require("./quarantine.cjs");
const {createMonitor}=require("./monitor.cjs");
const {spawn}=require("node:child_process");
const shieldSetup=require("./shield-setup.cjs");
const {createBridge}=require("./shield-bridge.cjs");
const shieldPairingPath=()=>path.join(app.getPath("userData"),"shield-pairings.bin");
async function loadShieldPairings(){
  if(!safeStorage.isEncryptionAvailable())return [];
  try{
    const bytes=await fsAsync.readFile(shieldPairingPath());
    return JSON.parse(safeStorage.decryptString(bytes));
  }catch{return [];}
}
async function saveShieldPairings(pairs){
  if(!safeStorage.isEncryptionAvailable())throw Error("Secure local credential storage is unavailable.");
  const filename=shieldPairingPath(),temp=filename+".tmp";
  await fsAsync.mkdir(path.dirname(filename),{recursive:true});
  const encrypted=safeStorage.encryptString(JSON.stringify(pairs));
  await fsAsync.writeFile(temp,encrypted,{mode:0o600});
  await fsAsync.rename(temp,filename);
}
const shieldBridge=createBridge({loadPairings:loadShieldPairings,savePairings:saveShieldPairings});

const APP_TITLE="Case Closed AI";
const SPLASH_MINIMUM_MS=3600;
const BACKGROUND_FLAG="--background";
// Packaged smoke tests use an explicit isolated profile, never a real user's cases.
const smokeMode=process.env.CASE_CLOSED_SMOKE_TEST==="1";
if(smokeMode){
  const smokeUserData=process.env.CASE_CLOSED_SMOKE_USER_DATA;
  if(!smokeUserData||!path.isAbsolute(smokeUserData))throw Error("Smoke tests require an absolute isolated user-data directory.");
  fs.mkdirSync(smokeUserData,{recursive:true});
  app.setPath("userData",smokeUserData);
}
const single=app.requestSingleInstanceLock();
if(!single){app.quit();}
let scanning=false,securityScan=false,quitting=false,mainWindow=null,splashWindow=null,alertWindow=null,tray=null,monitor=null;
let settings={background:true,notifications:true,autoStart:false};
let alertFinding=null;
const assetPath=name=>path.join(__dirname,"..","assets",name);
const validIcon=()=>{
  const filename=assetPath(process.platform==="win32"?"case-closed.ico":"case-closed.png");
  return fs.existsSync(filename)?filename:undefined;
};
function trayImage(){
  if(process.platform==="darwin"){
    const template=assetPath("case-closedTemplate.png");
    if(fs.existsSync(template)){
      const image=nativeImage.createFromPath(template);
      if(!image.isEmpty()){image.setTemplateImage(true);return image;}
    }
    const filename=validIcon();
    if(!filename)return null;
    const image=nativeImage.createFromPath(filename);
    return image.isEmpty()?null:image.resize({width:18,height:18});
  }
  return validIcon();
}
const settingsPath=()=>path.join(app.getPath("userData"),"preferences.json");
function sanitisePrefs(p){return {
  background:p?.background===true,
  notifications:p?.notifications!==false,
  autoStart:p?.autoStart===true
};}
async function loadSettings(){
  try{settings=sanitisePrefs(JSON.parse(await fsAsync.readFile(settingsPath(),"utf8")));}
  catch{settings={background:true,notifications:true,autoStart:false};}
}
async function saveSettings(){
  const filename=settingsPath();
  await fsAsync.mkdir(path.dirname(filename),{recursive:true});
  const tmp=filename+".tmp";
  await fsAsync.writeFile(tmp,JSON.stringify(settings,null,2),{encoding:"utf8",mode:0o600});
  await fsAsync.rename(tmp,filename);
}
function startupSupport(){return nativePlatform.startupAvailability(process.platform,app.isPackaged&&!smokeMode);}
function setStartup(enable){
  const support=startupSupport();
  if(!support.supported)return {...support,enabled:false};
  app.setLoginItemSettings({
    openAtLogin:enable,
    path:process.execPath,
    args:enable?[BACKGROUND_FLAG]:[]
  });
  const state=app.getLoginItemSettings({path:process.execPath,args:enable?[BACKGROUND_FLAG]:[]});
  return {supported:true,enabled:state.openAtLogin===true&&state.executableWillLaunchAtLogin!==false};
}
function getSettings(){
  const startup=startupSupport();
  return {...settings,monitor:monitor?.status(),startupSupported:startup.supported,startupReason:startup.reason,platform:process.platform};
}
function openMain(page="home"){
  if(!mainWindow||mainWindow.isDestroyed())createMainWindow();
  if(mainWindow.isMinimized())mainWindow.restore();
  mainWindow.show();mainWindow.focus();
  if(page!=="home")mainWindow.webContents.send("caseclosed:show-page",page);
}
function closeMascot(){
  if(alertWindow&&!alertWindow.isDestroyed())alertWindow.destroy();
  alertWindow=null;
}
function notifyFinding(items){
  if(!settings.notifications||!items?.length)return;
  const security=items.find(x=>x.severity==="security");
  const issue=security||items[0];
  alertFinding=issue;
  const title=security?"A security clue needs review":"Device issue needs your attention";
  const detail=security?security.detail+" — "+security.summary:issue.title+": "+issue.summary;
  try{
    if(Notification.isSupported()){
      const n=new Notification({title:"Case Closed AI — "+title,body:detail.slice(0,220),silent:false});
      n.on("click",()=>openMain("alerts"));
      n.show();
    }
  }catch(e){console.warn("Native notification unavailable",e.message);}
  showMascot({title,detail});
}
function showMascot(finding){
  if(!settings.notifications)return;
  closeMascot();
  const work=screen.getPrimaryDisplay().workArea;
  const w=390,h=178;
  alertWindow=new BrowserWindow({
    width:w,height:h,x:work.x+work.width-w-20,y:work.y+work.height-h-16,
    show:false,frame:false,resizable:false,movable:false,skipTaskbar:true,
    alwaysOnTop:true,focusable:false,transparent:true,hasShadow:false,
    backgroundColor:"#00000000",
    webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,
      preload:path.join(__dirname,"mascot-preload.cjs")}
  });
  alertWindow.setMenuBarVisibility(false);
  alertWindow.webContents.setWindowOpenHandler(()=>({action:"deny"}));
  alertWindow.webContents.on("will-navigate",event=>event.preventDefault());
  alertWindow.webContents.once("did-finish-load",()=>{
    if(alertWindow&&!alertWindow.isDestroyed()){
      alertWindow.showInactive();
      alertWindow.webContents.send("caseclosed:mascot-finding",finding);
    }
  });
  alertWindow.loadFile(path.join(__dirname,"mascot.html"));
  // The alert is transient. Existing findings remain available in the Alerts panel.
  const win=alertWindow;
  const dismissal=setTimeout(()=>{if(win&&!win.isDestroyed())win.destroy();},14000);
  dismissal.unref?.();
}
function createTray(){
  if(tray)return;
  try{
    const image=trayImage();
    if(!image){console.warn("No supported icon; tray unavailable");return;}
    tray=new Tray(image);
  }catch(error){console.warn("Tray unavailable:",error.message);return;}
  tray.setToolTip("Case Closed AI");
  tray.on("double-click",()=>openMain("alerts"));
  refreshTray();
}
function refreshTray(){
  if(!tray)return;
  tray.setContextMenu(Menu.buildFromTemplate([
    {label:"Open Case Closed AI",click:()=>openMain()},
    {label:"Review device alerts",click:()=>openMain("alerts")},
    {type:"separator"},
    {label:"Background monitoring",type:"checkbox",checked:settings.background,click:async item=>{
      settings.background=item.checked;monitor?.setEnabled(settings.background);await saveSettings();refreshTray();
    }},
    {type:"separator"},
    {label:"Quit Case Closed AI",click:()=>{quitting=true;monitor?.stop();app.quit();}}
  ]));
}
// Distribution shortcuts. The extension is offered unpacked for browser review;
// install must be a user action in Chrome/Edge (we do not bypass browser security).
const {shell}=require("electron");
function companionFile(type){
  const dir=app.isPackaged?process.resourcesPath:path.join(__dirname,"..");
  if(type==="shield")return app.isPackaged?path.join(dir,"case-closed-shield"):path.join(dir,"browser-extension");
  if(type==="preview")return app.isPackaged?path.join(dir,"website-preview","index.html"):path.join(dir,"site","index.html");
  return null;
}
const COMPANION_URLS={
  "website":"https://ahmirgrahams-gif.github.io/Case_closed/",
  "github-site":"https://github.com/ahmirgrahams-gif/Case_closed/tree/main/site",
  "shield-build":"https://github.com/ahmirgrahams-gif/Case_closed/actions/workflows/shield.yml",
  "chrome-extensions":"chrome://extensions",
  "edge-extensions":"edge://extensions"
};
ipcMain.handle("caseclosed:companion-action",async(_event,action)=>{
  if(action==="shield"){
    const folder=companionFile("shield");
    if(!fs.existsSync(path.join(folder,"manifest.json")))throw Error("The Shield extension files are missing from this installation.");
    const error=await shell.openPath(folder);
    if(error)throw Error(error);
    return {message:"Shield folder opened. In Chrome or Edge, enable Developer mode and choose Load unpacked, then select this folder."};
  }
  if(action==="preview"){
    const filename=companionFile("preview");
    if(!fs.existsSync(filename))throw Error("The offline website preview is not bundled with this installation.");
    const error=await shell.openPath(filename);
    if(error)throw Error(error);
    return {message:"Opened bundled product website preview in your default browser. This is a local preview, not a publicly hosted website."};
  }
  if(!Object.hasOwn(COMPANION_URLS,action))throw Error("Unsupported shortcut.");
  if(action==="chrome-extensions"||action==="edge-extensions"){
    // Browser-internal URLs are not ordinary OS URL associations.
    return {message:"Copy and paste "+COMPANION_URLS[action]+" into your browser address bar. Then enable Developer mode and choose Load unpacked."};
  }
  await shell.openExternal(COMPANION_URLS[action]);
  return {message:action==="website"?"Opened the expected public website address. If GitHub Pages is not enabled, the site may not be published yet.":"Opened the project resource in your default browser."};
});

async function browserManager(browser){
 const available=shieldSetup.installedBrowsers();
 const found=available.find(item=>item.id===browser);
 if(!found)throw Error("This browser was not detected on your computer. Install Chrome or Edge, then refresh.");
 await new Promise((resolve,reject)=>{
   const launch=shieldSetup.browserLaunch(found);
   const child=spawn(launch.command,launch.args,
     {windowsHide:false,detached:!launch.waitForExit,stdio:"ignore"});
   child.once("error",reject);
   if(launch.waitForExit)child.once("exit",code=>code===0?resolve():reject(Error("The browser could not be opened. Open its extensions page manually.")));
   else child.once("spawn",()=>{child.unref();resolve();});
 });
 return {message:"Opened "+found.label+"'s extensions manager. Enable Developer mode and use Load unpacked for the bundled Shield folder."};
}
ipcMain.handle("caseclosed:shield-setup-status",()=>{
 const bridge=shieldBridge.status();
 return {...bridge,browsers:shieldSetup.installedBrowsers().map(({id,label})=>({id,label})),
  storeListings:shieldSetup.listings()};
});
ipcMain.handle("caseclosed:shield-pair-code",()=>shieldBridge.newCode());
ipcMain.handle("caseclosed:shield-open-manager",(_event,browser)=>browserManager(browser));
ipcMain.handle("caseclosed:shield-open-store",async(_event,browser)=>{
 const url=shieldSetup.listings()[browser];
 if(!url)throw Error("Case Closed Shield is not published in this browser's official store yet. Use the developer-preview installation instructions.");
 await shell.openExternal(url);
 return {message:"Opened the official "+(browser==="chrome"?"Chrome Web Store":"Microsoft Edge Add-ons")+" listing. Approve installation in your browser."};
});

ipcMain.handle("caseclosed:capabilities",()=>{
  const startup=startupSupport();
  return {...diagnostics.getCapabilities(),startupAtLogin:startup.supported,startupReason:startup.reason,version:app.getVersion()};
});
ipcMain.handle("caseclosed:ollama-status",()=>ollama.status());
ipcMain.handle("caseclosed:ollama-investigate",(_event,payload)=>ollama.investigate(payload));
let pullingModel=false;
ipcMain.handle("caseclosed:ollama-pull",async(event,model)=>{
  if(pullingModel)throw Error("A Qwen3.5 download is already running.");
  pullingModel=true;
  try{
    const sender=event.sender;
    const result=await ollama.pull(model,progress=>{
      if(!sender.isDestroyed())sender.send("caseclosed:ollama-progress",progress);
    });
    return result;
  }finally{pullingModel=false;}
});
ipcMain.handle("caseclosed:ollama-install-help",()=>{
  const {shell}=require("electron");
  return shell.openExternal(nativePlatform.ollamaDownloadUrl());
});
ipcMain.handle("caseclosed:cloud-status",()=>cloudAI.health());
ipcMain.handle("caseclosed:cloud-investigate",(_event,payload)=>cloudAI.investigate(payload));
ipcMain.handle("caseclosed:scan",async(_event,options)=>{
  if(scanning)throw new Error("A diagnostic scan is already running.");
  scanning=true;try{return await diagnostics.runHealthScan({internet:options?.internet===true});}
  finally{scanning=false;}
});
ipcMain.handle("caseclosed:defender",async()=>{
  if(securityScan)throw new Error("A Defender scan request is already running.");
  securityScan=true;try{return await diagnostics.requestDefenderQuickScan();}
  finally{securityScan=false;}
});
ipcMain.handle("caseclosed:history",()=>defenderHistory());
ipcMain.handle("caseclosed:file-inspect",async event=>{
  let resources=[];
  try{const history=await defenderHistory();resources=history.detections.flatMap(d=>d.resources);}catch{}
  return fileReview.inspectSelected(BrowserWindow.fromWebContents(event.sender),resources);
});
ipcMain.handle("caseclosed:file-recycle",event=>fileReview.recycleSelected(BrowserWindow.fromWebContents(event.sender)));
ipcMain.handle("caseclosed:vault-hold",async event=>{
 const result=await reviewVault.quarantine(BrowserWindow.fromWebContents(event.sender),fileReview.getSelection());
 if(result.moved)fileReview.clearSelection();
 return result;
});
ipcMain.handle("caseclosed:vault-list",()=>reviewVault.list());
ipcMain.handle("caseclosed:vault-restore",(event,id)=>reviewVault.restore(BrowserWindow.fromWebContents(event.sender),id));
ipcMain.handle("caseclosed:monitor-status",()=>getSettings());
ipcMain.handle("caseclosed:monitor-now",async()=>{await monitor?.checkNow(true);return getSettings();});
ipcMain.handle("caseclosed:monitor-settings",async(_event,values)=>{
  const v=values||{};
  if(typeof v.background==="boolean")settings.background=v.background;
  if(typeof v.notifications==="boolean")settings.notifications=v.notifications;
  if(typeof v.autoStart==="boolean"){
    const startup=setStartup(v.autoStart);
    settings.autoStart=startup.enabled;
    if(v.autoStart&&!startup.supported)throw Error(startup.reason);
  }
  await saveSettings();monitor?.setEnabled(settings.background);refreshTray();
  return getSettings();
});
ipcMain.on("caseclosed:mascot-review",()=>{closeMascot();openMain("alerts");});
ipcMain.on("caseclosed:mascot-dismiss",()=>closeMascot());

function createMainWindow(){
  if(mainWindow&&!mainWindow.isDestroyed())return mainWindow;
  const options={show:false,width:1240,height:840,minWidth:800,minHeight:600,
    backgroundColor:"#111419",title:APP_TITLE,webPreferences:{
      nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,
      preload:path.join(__dirname,"preload.cjs")
    }};
  if(process.platform==="win32"){
    options.titleBarStyle="hidden";
    options.titleBarOverlay={color:"#17191e",symbolColor:"#efe7dc",height:44};
  }
  if(validIcon())options.icon=validIcon();
  mainWindow=new BrowserWindow(options);
  mainWindow.setMenuBarVisibility(false);
  mainWindow.autoHideMenuBar=true;
  mainWindow.webContents.setWindowOpenHandler(()=>({action:"deny"}));
  mainWindow.webContents.on("will-navigate",event=>event.preventDefault());
  mainWindow.on("close",event=>{
    if(!quitting&&tray){
      event.preventDefault();mainWindow.hide();
    }
  });
  mainWindow.on("closed",()=>{mainWindow=null;});
  mainWindow.loadFile(path.join(__dirname,"..","index.html"));
  return mainWindow;
}
function createSplash(){
  const options={width:690,height:445,frame:false,show:false,resizable:false,maximizable:false,
    minimizable:false,skipTaskbar:true,center:true,backgroundColor:"#101318",
    title:APP_TITLE+" — Starting",webPreferences:{
      nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true
    }};
  if(validIcon())options.icon=validIcon();
  splashWindow=new BrowserWindow(options);
  splashWindow.webContents.setWindowOpenHandler(()=>({action:"deny"}));
  splashWindow.webContents.on("will-navigate",event=>event.preventDefault());
  splashWindow.on("closed",()=>{splashWindow=null;});
  splashWindow.once("ready-to-show",()=>splashWindow?.show());
  splashWindow.loadFile(path.join(__dirname,"splash.html"));
  return splashWindow;
}
async function launchWithIntro(){
  const splash=createSplash();
  const minimum=new Promise(resolve=>setTimeout(resolve,SPLASH_MINIMUM_MS));
  const main=createMainWindow();
  const ready=new Promise(resolve=>{
    if(main.webContents.isLoading()===false){resolve(true);return;}
    main.webContents.once("did-finish-load",()=>resolve(true));
    main.webContents.once("did-fail-load",()=>resolve(false));
  });
  const [loaded]=await Promise.all([ready,minimum]);
  if(splash&&!splash.isDestroyed())splash.close();
  if(main&&!main.isDestroyed()){
    openMain();
    if(!loaded)main.webContents.reload();
  }
}
if(single)app.on("second-instance",()=>openMain());
app.on("before-quit",()=>{quitting=true;monitor?.stop();shieldBridge.stop().catch(()=>{});});
app.on("window-all-closed",()=>{
  // macOS keeps the application available from its Dock/menu until Quit is chosen.
  if(process.platform!=="darwin"&&!tray)app.quit();
});
app.whenReady().then(async()=>{
  if(!single)return;
  if(process.platform==="darwin"){
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {label:APP_TITLE,submenu:[{role:"about"},{type:"separator"},{role:"services"},{type:"separator"},{role:"hide"},{role:"hideOthers"},{role:"unhide"},{type:"separator"},{role:"quit"}]},
      {role:"editMenu"},
      {label:"View",submenu:[{role:"resetZoom"},{role:"zoomIn"},{role:"zoomOut"},{type:"separator"},{role:"togglefullscreen"}]},
      {role:"windowMenu"}
    ]));
  }else Menu.setApplicationMenu(null);
  if(process.platform==="win32")app.setAppUserModelId("ai.caseclosed.desktop");
  await loadSettings();
  if(!startupSupport().supported)settings.autoStart=false;
  if(smokeMode)settings={background:false,notifications:false,autoStart:false};
  try{await shieldBridge.start();}catch(err){console.warn("Shield connection bridge unavailable:",err.message);}
  monitor=createMonitor({
    onFindings:async findings=>{notifyFinding(findings);},
    onError:err=>console.warn("Background scan error:",err.message)
  });
  createTray();
  monitor.setEnabled(settings.background);
  if(process.argv.includes(BACKGROUND_FLAG)){
    createMainWindow(); // Hidden resident window and active tray service.
  }else{
    launchWithIntro();
  }
  app.on("activate",()=>openMain());
});
