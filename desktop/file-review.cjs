"use strict";
/**
 * File review is explicitly user initiated. There is no filename-based
 * "malware detection": provenance is reported and removal requires consent.
 */
const fs=require("node:fs/promises");
const path=require("node:path");
const crypto=require("node:crypto");
const {createReadStream}=require("node:fs");
const nativePlatform=require("./platform-native.cjs");
const {execFile}=require("node:child_process");
const {promisify}=require("node:util");
const {referencedByDefender,signatureExplanation}=require("./file-evidence.cjs");
const runFile=promisify(execFile);
const MAX_HASH_BYTES=256*1024*1024;
async function publisherSignature(filename,{platform=process.platform,run=runFile}={}){
 if(platform!=="win32")return null;
 const script=[
  "$ErrorActionPreference='Stop'",
  "$sig=Get-AuthenticodeSignature -LiteralPath $env:CCAI_REVIEW_PATH",
  "$subject=if($sig.SignerCertificate){$sig.SignerCertificate.Subject}else{$null}",
  "@{Status=[string]$sig.Status;Signer=$subject} | ConvertTo-Json -Compress"
 ].join("\n");
 try{
  const r=await run("powershell.exe",["-NoLogo","-NoProfile","-NonInteractive","-Command",script],
   {windowsHide:true,timeout:16000,maxBuffer:8192,env:{...process.env,CCAI_REVIEW_PATH:filename}});
  const data=JSON.parse(r.stdout.trim());
  return {status:String(data.Status||"Unknown").slice(0,80),signer:data.Signer?String(data.Signer).slice(0,240):null};
 }catch{return null;}
}

let selected=null;
function isProtected(target,options){return nativePlatform.isProtectedPath(target,options);}
function normalizeDefenderResources(resources){
  const items=Array.isArray(resources)?resources:(typeof resources==="string"?[resources]:[]);
  return items.map(x=>String(x).slice(0,700));
}
async function inspectSelected(win,reportedResources=[]){
  const {dialog}=require("electron");
  const pick=await dialog.showOpenDialog(win,{title:"Choose a file to inspect",properties:["openFile"],buttonLabel:"Inspect file"});
  if(pick.canceled||!pick.filePaths?.length)return null;
  selected=null;
  const pickedStat=await fs.lstat(pick.filePaths[0]);
  if(!pickedStat.isFile()||pickedStat.isSymbolicLink())throw new Error("Choose an ordinary file, not a linked file or application bundle. This tool does not scan an entire app.");
  const filename=await fs.realpath(pick.filePaths[0]);
  const stat=await fs.lstat(filename);
  if(!stat.isFile()||stat.isSymbolicLink())throw new Error("Only ordinary files can be inspected.");
  const reason=[];
  if(isProtected(filename))reason.push("Protected OS or application location. Removal is blocked.");
  const ext=path.extname(filename).toLowerCase();
  if([".exe",".dll",".bat",".cmd",".ps1",".scr",".js",".vbs",".msi",".sh",".command",".zsh",".bash",".py",".rb",".pl"].includes(ext)){
    reason.push("This is an executable or script type, which is capable of running code. That alone is not proof of malware.");
  }else if([".dmg",".pkg"].includes(ext)){
    reason.push("This disk image or installer may contain executable software. Its file type alone is not proof of malware.");
  }else{
    reason.push("File type alone is not evidence that this file is malicious.");
  }
  const resources=normalizeDefenderResources(reportedResources);
  const match=process.platform==="win32"&&referencedByDefender(filename,resources);
  if(match)reason.unshift("One or more recorded Defender detections referenced this path. Review details in Windows Security before acting.");
  else if(process.platform==="win32")reason.push("No exact file-path link to the provided Defender detections was established.");
  else reason.push("This build does not read macOS or Linux antivirus detection history. The file has not been scanned for malware.");
  if(stat.nlink>1)reason.push("This file has multiple hard links. Removal through this tool is blocked.");
  let sha256=null;
  if(stat.size<=MAX_HASH_BYTES){
    sha256=await new Promise((resolve,reject)=>{
      const h=crypto.createHash("sha256");const stream=createReadStream(filename);
      stream.on("data",x=>h.update(x));stream.on("end",()=>resolve(h.digest("hex")));stream.on("error",reject);
    });
  }
  const signature=await publisherSignature(filename);
  reason.push(signatureExplanation(signature,process.platform));
  const result={name:path.basename(filename),path:filename,bytes:stat.size,sha256,signature,
    modifiedAt:stat.mtime.toISOString(),extension:ext,
    reasons:reason,reportedByDefender:match,defenderHistoryAvailable:process.platform==="win32",publisherSignatureAvailable:process.platform==="win32",platform:process.platform,
    classification:match?"Referenced by Defender history":"Not classified as malicious",
    canRecycle:!isProtected(filename)&&stat.nlink<=1,canExplain:true};
  selected={path:filename,modifiedMs:stat.mtimeMs,size:stat.size,sha256,canRecycle:result.canRecycle};
  return result;
}
async function recycleSelected(win){
  const {dialog,shell}=require("electron");
  const trash=nativePlatform.recycleTargetName();
  const item=selected;
  if(!item)throw new Error("Select and inspect a file first.");
  if(!item.canRecycle||isProtected(item.path))throw new Error("This file is inside a protected system or application location.");
  const current=await fs.lstat(item.path);
  if(!current.isFile()||current.isSymbolicLink()||current.size!==item.size||Math.abs(current.mtimeMs-item.modifiedMs)>10)
    throw new Error("The file changed since inspection. Inspect it again before making a decision.");
  const response=await dialog.showMessageBox(win,{
    type:"warning",title:"Move selected file to "+trash+"?",
    message:"You are about to remove this file from its current location.",
    detail:item.path+"\n\nCase Closed AI has NOT proven this file is malware. Choose Move only if you recognize and approve the action. Moving it may disrupt applications. "+(process.platform==="win32"?"Review Windows Security first.":"Use trusted security software or ask IT support if you are unsure."),
    buttons:["Cancel","Move to "+trash],defaultId:0,cancelId:0,noLink:true
  });
  if(response.response!==1)return {moved:false};
  await shell.trashItem(item.path);
  selected=null;
  return {moved:true,message:"File moved to "+trash+". It was not permanently deleted."};
}
module.exports={inspectSelected,recycleSelected,isProtected,normalizeDefenderResources,publisherSignature,
 getSelection:()=>selected?{...selected,mtimeMs:selected.modifiedMs,sha256:selected.sha256||null}:null,
 clearSelection:()=>{selected=null;}};
