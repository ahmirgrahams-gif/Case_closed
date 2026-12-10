"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const native=require("../desktop/platform-native.cjs");
const diagnostics=require("../desktop/diagnostics.cjs");
const {defenderHistory}=require("../desktop/defender-history.cjs");
const {publisherSignature}=require("../desktop/file-review.cjs");
const {signatureExplanation}=require("../desktop/file-evidence.cjs");
const vault=require("../desktop/quarantine-policy.cjs");

test("Mac capabilities expose real measurements without advertising Windows security features",()=>{
 const mac=diagnostics.getCapabilities("darwin","arm64");
 assert.equal(mac.platformName,"macOS");
 assert.equal(mac.architecture,"arm64");
 assert.equal(mac.readOnlyHealthChecks,true);
 assert.equal(mac.fileReview,true);
 assert.equal(mac.fileTrash,true);
 for(const key of ["defenderQuickScan","defenderHistory","windowsSecurity","publisherSignature","memoryPressure","malwareScan"]){assert.equal(mac[key],false,key);}
 const windows=diagnostics.getCapabilities("win32","x64");
 for(const key of ["defenderQuickScan","defenderHistory","windowsSecurity","publisherSignature"]){assert.equal(windows[key],true,key);}
});

test("Mac health scan never invokes Windows or internet probes without approval",async()=>{
 let windowsCalled=0,internetCalled=0,portableCalled=0;
 const report=await diagnostics.runHealthScan({internet:false},{
  platform:"darwin",measureCpu:async()=>12,
  windowsInfo:async()=>{windowsCalled++;throw Error("Windows commands must not run");},
  portableDisks:async()=>{portableCalled++;return [{label:"Home volume",size:100,free:45}];},
  probeInternet:async()=>{internetCalled++;return {dns:true,https:true};},
  os:{freemem:()=>1,totalmem:()=>100,release:()=>"23.6.0"}
 });
 assert.equal(windowsCalled,0);
 assert.equal(internetCalled,0);
 assert.equal(portableCalled,1);
 assert.equal(report.platform,"darwin");
 assert.equal(report.checks.find(item=>item.id==="memory").status,"unknown");
 assert.equal(report.checks.find(item=>item.id==="network").status,"unknown");
 assert.ok(!report.checks.some(item=>item.id==="defender"||item.id==="firewall"));
 assert.match(report.limitations.join(" "),/XProtect.*not checked/);
});

test("Windows scan retains Defender and firewall observations",async()=>{
 const report=await diagnostics.runHealthScan({internet:false},{
  platform:"win32",measureCpu:async()=>15,
  windowsInfo:async()=>({disks:[{label:"C:",size:100,free:40}],defender:{available:true,antivirusEnabled:true,realtimeEnabled:true},firewall:[{name:"Public",enabled:true}]}),
  portableDisks:async()=>{throw Error("Windows should use its native volume query");},
  os:{freemem:()=>40,totalmem:()=>100,release:()=>"10.0"}
 });
 assert.equal(report.checks.find(item=>item.id==="defender").status,"ok");
 assert.equal(report.checks.find(item=>item.id==="firewall").status,"ok");
});

test("Mac Defender and Authenticode operations are guarded before launching a command",async()=>{
 let launches=0;
 const forbidden=async()=>{launches++;throw Error("Must not launch PowerShell");};
 await assert.rejects(()=>diagnostics.requestDefenderQuickScan({platform:"darwin",runPowerShell:forbidden}),/requires Windows/);
 const history=await defenderHistory({platform:"darwin",runFile:forbidden});
 assert.equal(history.available,false);
 assert.deepEqual(history.detections,[]);
 assert.match(history.reason,/does not read XProtect/);
 assert.equal(await publisherSignature("/Users/test/Downloads/file.pkg",{platform:"darwin",run:forbidden}),null);
 assert.equal(launches,0);
 assert.match(signatureExplanation(null,"darwin"),/macOS code-signature validation is not performed/);
});

test("Windows security adapters preserve delegated scan/signature behavior",async()=>{
 let scanCommand;
 const scan=await diagnostics.requestDefenderQuickScan({platform:"win32",runPowerShell:async command=>{scanCommand=command;return JSON.stringify({Requested:true,At:"2026-12-10T00:00:00Z"});}});
 assert.equal(scan.requested,true);
 assert.match(scanCommand,/Start-MpScan -ScanType QuickScan/);
 const signature=await publisherSignature("C:\\Users\\Test\\Downloads\\setup.exe",{platform:"win32",run:async(command,args,options)=>{
  assert.equal(command,"powershell.exe");
  assert.equal(options.env.CCAI_REVIEW_PATH,"C:\\Users\\Test\\Downloads\\setup.exe");
  return {stdout:JSON.stringify({Status:"Valid",Signer:"CN=Test Publisher"})};
 }});
 assert.equal(signature.status,"Valid");
 assert.match(signatureExplanation(signature,"win32"),/does not prove/);
});

test("Mac review builds do not pretend to register login items and downloads use correct OS",()=>{
 assert.equal(native.startupAvailability("darwin",true).supported,false);
 assert.match(native.startupAvailability("darwin",true).reason,/does not configure login startup/);
 assert.equal(native.startupAvailability("win32",true).supported,true);
 assert.equal(native.startupAvailability("win32",false).supported,false);
 assert.equal(native.ollamaDownloadUrl("darwin"),"https://ollama.com/download/mac");
 assert.equal(native.ollamaDownloadUrl("win32"),"https://ollama.com/download/windows");
 assert.equal(native.recycleTargetName("darwin"),"Trash");
 assert.equal(native.recycleTargetName("win32"),"Recycle Bin");
});

test("Mac file actions protect OS files, user Library and application bundle contents",()=>{
 const options={platform:"darwin",home:"/Users/Test"};
 for(const filename of ["/System/Library/item","/Library/item","/Applications/Tool.app/Contents/MacOS/tool","/usr/bin/tool","/private/etc/config","/Users/Test/Library/Preferences/settings","/Users/Test/Applications/Tool.app/Contents/MacOS/tool","/Users/Test/Downloads/Tool.app/Contents/MacOS/tool"]){
  assert.equal(native.isProtectedPath(filename,options),true,filename);
 }
 assert.equal(native.isProtectedPath("/Users/Test/Downloads/report.pdf",options),false);
 assert.equal(vault.eligible("/Users/Test/Downloads/Tool.app/Contents/MacOS/tool",options).ok,false);
 assert.equal(vault.eligible("/Users/Test/Downloads/report.pdf",options).ok,true);
 assert.equal(vault.eligible("/Users/Test/Downloads-other/report.pdf",options).ok,false);
 assert.equal(vault.eligible("/Users/Test/downloads/report.pdf",options).ok,false,"Do not conflate separate directories on a case-sensitive Mac volume");
});

test("path identity preserves macOS case-sensitive files while accepting Windows case equivalents",()=>{
 assert.equal(native.sameLocalPath("/Users/Test/Downloads/Report.txt","/Users/Test/Downloads/report.txt","darwin"),false);
 assert.equal(native.sameLocalPath("C:\\Users\\Test\\file.txt","c:\\users\\test\\FILE.txt","win32"),true);
 assert.equal(native.isProtectedPath("C:\\Windows\\System32\\file.dll",{platform:"win32",env:{WINDIR:"C:\\Windows"},home:"C:\\Users\\Test"}),true);
});
