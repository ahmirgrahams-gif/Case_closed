'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function section(start,end){
 const first=source.indexOf(start),last=source.indexOf(end,first);
 assert.ok(first>=0&&last>first,'Actual renderer section must be available: '+start);
 return source.slice(first,last);
}
const scanRenderer=section('let deviceScan=null;','let smartReport=""');
const alertsRenderer=section('function renderAlerts(){','if(window.caseClosedDevice?.onShowPage)');
const localSetup=section('function renderLocalAISetup(){','function renderSmart(){');
function renderer(platform,overrides={}){
 const native=platform!==null;
 const caps=native?{native:true,platform,defenderQuickScan:platform==='win32',defenderHistory:platform==='win32',
  windowsSecurity:platform==='win32',publisherSignature:platform==='win32',...overrides}:null;
 const context={window:{caseClosedDevice:native?{
   scan:()=>{},requestDefenderQuickScan:()=>{},localStatus:()=>{},localInvestigate:()=>{},openOllamaDownload:()=>{}
  }:undefined},caps,route:'scan',app:{innerHTML:''},html:value=>String(value??''),
  document:{querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null},
  alertState:{background:true,notifications:true,autoStart:false,startupSupported:false,
   startupReason:platform==='darwin'?'This unsigned Mac review build does not configure login startup. Open the app manually.':'',
   monitor:{issues:[],history:{available:false,detections:[]}}},
  alertLoading:false,alertError:'',heldFiles:[],heldBusy:false,inspectedFile:{name:'note.txt',path:'/Users/Tester/note.txt',sha256:'example',reasons:[],canRecycle:true,classification:'Not classified as malicious'},fileMessage:'',
  localState:{running:false,installed:[]},localModel:'qwen3.5:4b',localPullBusy:false,localBusy:false,localProgress:''};
 vm.createContext(context);
 vm.runInContext(scanRenderer+'\n'+alertsRenderer+'\n'+localSetup,context);
 vm.runInContext('deviceCapabilities=caps;',context);
 return {context,run:code=>vm.runInContext(code,context),html:()=>context.app.innerHTML};
}

test('macOS renderer does not expose native Windows security actions or imply a code-signing check',()=>{
 const view=renderer('darwin');
 view.run('renderScan()');
 assert.match(view.html(),/Checks available memory, CPU activity and storage on this Mac/);
 assert.doesNotMatch(view.html(),/id="defender-request"|Windows Firewall|Windows Security · Quick Scan/);
 view.run('route="alerts";renderAlerts()');
 assert.match(view.html(),/macOS security limits/);
 assert.match(view.html(),/does not check macOS code signing or malware/);
 assert.match(view.html(),/Move to Trash/);
 assert.match(view.html(),/menu bar/);
 assert.match(view.html(),/does not configure login startup/);
 assert.doesNotMatch(view.html(),/Microsoft Defender detection history|Publisher signature:|signing in to Windows/);
 const setup=view.run('renderLocalAISetup()');
 assert.match(setup,/Get Ollama for macOS/);
 assert.doesNotMatch(setup,/Get Ollama for Windows/);
});

test('Windows security controls require explicit platform capabilities and remain available when supported',()=>{
 const supported=renderer('win32');
 supported.run('renderScan()');
 assert.match(supported.html(),/id="defender-request"/);
 assert.match(supported.html(),/Windows Firewall and Microsoft Defender status/);
 supported.run('route="alerts";renderAlerts()');
 assert.match(supported.html(),/Microsoft Defender detection history/);
 assert.match(supported.html(),/Publisher signature: Unavailable/);
 assert.match(supported.html(),/Move to Recycle Bin/);
 const restricted=renderer('win32',{defenderQuickScan:false,defenderHistory:false,windowsSecurity:false});
 restricted.run('renderScan()');
 assert.doesNotMatch(restricted.html(),/id="defender-request"/);
 restricted.run('route="alerts";renderAlerts()');
 assert.doesNotMatch(restricted.html(),/Microsoft Defender detection history/);
});

test('browser preview does not render native scan, file or Ollama installation controls',()=>{
 const view=renderer(null);
 view.run('renderScan()');
 assert.match(view.html(),/This browser preview cannot access device information/);
 assert.doesNotMatch(view.html(),/id="scan-now"|id="defender-request"/);
 view.run('route="alerts";renderAlerts()');
 assert.doesNotMatch(view.html(),/id="file-inspect"|Microsoft Defender detection history/);
 const setup=view.run('renderLocalAISetup()');
 assert.match(setup,/This browser preview provides offline guided troubleshooting/);
 assert.doesNotMatch(setup,/id="local-install-ollama"|id="local-download"|id="smart-local-begin"/);
});

test('scan limitations returned by the native bridge remain visible beside measurements',()=>{
 const view=renderer('darwin');
 view.run(`deviceScan={checks:[],limitations:['No malware or code-signing inspection is performed.']};renderScan();`);
 assert.match(view.html(),/Scan limits/);
 assert.match(view.html(),/No malware or code-signing inspection is performed/);
});

// A native response can finish after the user opens a different screen. Use
// the real renderer entry points so the Casebook cannot be replaced by that work.
test('late native refreshes cannot replace the current Casebook screen',()=>{
 const view=renderer('darwin');
 const smartRenderer=section('function renderSmart(){','let alertState=null');
 const companionRenderer=section('function renderCompanion(){','function renderUpdates(){');
 vm.runInContext(smartRenderer+'\n'+companionRenderer,view.context);
 view.context.route='cases';
 view.context.app.innerHTML='<article class="saved-case">Recorded monitor result</article>';
 for(const render of ['renderScan()','renderAlerts()','renderSmart()','renderCompanion()']){
  view.run(render);
  assert.equal(view.html(),'<article class="saved-case">Recorded monitor result</article>',render+' must keep the current page');
 }
});
