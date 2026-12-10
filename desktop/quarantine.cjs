"use strict";
const {app,dialog}=require("electron");
const fs=require("node:fs/promises");
const {createReadStream,constants}=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const {eligible,validId,MAX_QUARANTINE_BYTES}=require("./quarantine-policy.cjs");
const {sameLocalPath}=require("./platform-native.cjs");
const vaultPath=()=>path.join(app.getPath("userData"),"review-vault");
const sourceFile=id=>path.join(vaultPath(),id+".held");
const metaFile=id=>path.join(vaultPath(),id+".json");
async function digest(filename){
 return new Promise((resolve,reject)=>{
  const hash=crypto.createHash("sha256"),r=createReadStream(filename);
  r.on("data",buf=>hash.update(buf));r.on("end",()=>resolve(hash.digest("hex")));r.on("error",reject);
 });
}
async function inspectFile(file){
 const policy=eligible(file);
 if(!policy.ok)throw Error(policy.reason);
 const canonical=await fs.realpath(file);
 const status=await fs.lstat(file);
 if(!status.isFile()||status.isSymbolicLink()||status.nlink>1)throw Error("Only ordinary, non-linked files can enter the review vault.");
 if(status.size>MAX_QUARANTINE_BYTES)throw Error("Review vault limit is 128 MiB per file.");
 if(!sameLocalPath(canonical,file))throw Error("Linked or redirected file paths are not supported.");
 return {path:canonical,size:status.size,mtimeMs:status.mtimeMs,sha256:await digest(canonical)};
}
async function quarantine(win,selection){
 if(!selection||typeof selection.path!=="string")throw Error("Inspect a file first.");
 const current=await inspectFile(selection.path);
 if(current.size!==selection.size||Math.abs(current.mtimeMs-selection.mtimeMs)>10||(selection.sha256&&current.sha256!==selection.sha256))
   throw Error("The file changed since inspection. Inspect it again.");
 const result=await dialog.showMessageBox(win,{
  type:"warning",title:"Hold file for manual review?",message:"Move this file out of its original folder?",
  detail:current.path+"\n\nCase Closed AI has NOT verified this is malware. The review vault is not a certified antivirus quarantine. Only place files here if you understand they may be important to other programs. They can be restored from Case Closed AI.",
  buttons:["Cancel","Move to review vault"],defaultId:0,cancelId:0,noLink:true
 });
 if(result.response!==1)return {moved:false};
 await fs.mkdir(vaultPath(),{recursive:true});
 const id=crypto.randomUUID();
 const info={id,name:path.basename(current.path),originalPath:current.path,size:current.size,sha256:current.sha256,
  heldAt:new Date().toISOString(),reason:"Held at user's explicit request; malware status unverified"};
 await fs.writeFile(metaFile(id),JSON.stringify(info,null,2),{flag:"wx",mode:0o600});
 try{await fs.rename(current.path,sourceFile(id));}
 catch(error){await fs.unlink(metaFile(id)).catch(()=>{});throw new Error("Could not move file into vault. The file was not intentionally deleted. "+error.message);}
 return {moved:true,item:info,message:"File moved into the review vault. Use Restore to put it back. This does not prove it is malware."};
}
async function list(){
 await fs.mkdir(vaultPath(),{recursive:true});
 const files=await fs.readdir(vaultPath());
 const results=[];
 for(const entry of files.filter(x=>x.endsWith(".json")).slice(0,100)){
  const id=entry.slice(0,-5);
  if(!validId(id))continue;
  try{
   const meta=JSON.parse(await fs.readFile(metaFile(id),"utf8"));
   if(meta.id!==id||typeof meta.originalPath!=="string")continue;
   const stat=await fs.lstat(sourceFile(id));if(!stat.isFile()||stat.isSymbolicLink())continue;
   results.push({id,name:String(meta.name||"File").slice(0,160),originalPath:meta.originalPath,
    size:stat.size,sha256:meta.sha256,heldAt:meta.heldAt,reason:meta.reason});
  }catch{}
 }
 return results.sort((a,b)=>String(b.heldAt).localeCompare(String(a.heldAt)));
}
async function restore(win,id){
 if(!validId(id))throw Error("Invalid review-vault entry.");
 const items=await list(),item=items.find(x=>x.id===id);
 if(!item)throw Error("This file is no longer available in the review vault.");
 const policy=eligible(item.originalPath);
 if(!policy.ok)throw Error(policy.reason);
 const parent=path.dirname(item.originalPath),realParent=await fs.realpath(parent);
 if(!sameLocalPath(realParent,parent))throw Error("The original folder is now a link. Restore manually after reviewing it.");
 const held=sourceFile(id);
 if((await digest(held))!==item.sha256)throw Error("File content has changed while held. Restore is blocked.");
 try{await fs.lstat(item.originalPath);throw Error("A file already exists at the original location. Restore will not overwrite it.");}
 catch(e){if(e.code!=="ENOENT")throw e;}
 const confirmed=await dialog.showMessageBox(win,{
  type:"warning",title:"Restore file from review vault?",
  message:"Restore "+item.name+" to its original folder?",
  detail:item.originalPath+"\n\nThis file might still be unsafe. Case Closed AI has not certified it. "+(process.platform==="win32"?"Consider checking the file in Windows Security before restoring.":"Review it with trusted security software or IT support before restoring."),
  buttons:["Cancel","Restore"],defaultId:0,cancelId:0,noLink:true
 });
 if(confirmed.response!==1)return {restored:false};
 // COPYFILE_EXCL prevents accidentally overwriting files created after the confirmation.
 await fs.copyFile(held,item.originalPath,constants.COPYFILE_EXCL);
 try{
  if((await digest(item.originalPath))!==item.sha256)throw Error("Restored content failed verification.");
 }catch(error){
  await fs.unlink(item.originalPath).catch(()=>{});throw error;
 }
 await fs.unlink(held);
 await fs.unlink(metaFile(id));
 return {restored:true,message:"File restored to its original path. Its safety has not been verified."};
}
module.exports={quarantine,list,restore,inspectFile};
