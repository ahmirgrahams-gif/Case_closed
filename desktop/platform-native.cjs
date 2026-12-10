"use strict";
const path=require("node:path");
const os=require("node:os");

function platformName(platform=process.platform){
  return platform==="darwin"?"macOS":platform==="win32"?"Windows":platform==="linux"?"Linux":platform;
}
function capabilities(platform=process.platform,architecture=process.arch){
  const windows=platform==="win32";
  return {
    native:true,platform,platformName:platformName(platform),architecture,
    defenderQuickScan:windows,defenderHistory:windows,windowsSecurity:windows,
    publisherSignature:windows,readOnlyHealthChecks:true,memoryPressure:false,
    fileReview:true,fileTrash:true,backgroundMonitoring:true,malwareScan:false
  };
}
function startupAvailability(platform=process.platform,packaged=false){
  if(platform==="darwin")return {supported:false,reason:"This Mac review build does not configure login startup. Open the app manually."};
  if(!packaged)return {supported:false,reason:"Login startup is available only in an installed Windows build."};
  if(platform!=="win32")return {supported:false,reason:"This build does not configure login startup on this operating system."};
  return {supported:true,reason:null};
}
function ollamaDownloadUrl(platform=process.platform){
  return "https://ollama.com/download/"+(platform==="darwin"?"mac":platform==="win32"?"windows":"linux");
}
function recycleTargetName(platform=process.platform){return platform==="win32"?"Recycle Bin":"Trash";}
function canonicalPath(value,platform=process.platform){
  const paths=platform==="win32"?path.win32:path.posix;
  const resolved=paths.resolve(String(value||"")).replace(/[\\/]+$/,"");
  return platform==="win32"?resolved.toLowerCase():resolved;
}
function sameLocalPath(first,second,platform=process.platform){return canonicalPath(first,platform)===canonicalPath(second,platform);}
function isProtectedPath(target,{platform=process.platform,env=process.env,home=os.homedir()}={}){
  const paths=platform==="win32"?path.win32:path.posix;
  // Protect macOS system/application paths conservatively on both case-sensitive
  // and case-insensitive volumes. Review-vault identity checks remain case-aware.
  const normalized=canonicalPath(target,platform).toLowerCase();
  let roots;
  if(platform==="win32"){
    roots=[env.WINDIR,env.SystemRoot,env.ProgramFiles,env.PROGRAMFILES,env["ProgramFiles(x86)"],env["PROGRAMFILES(X86)"],env.ProgramData].filter(Boolean);
  }else if(platform==="darwin"){
    roots=["/System","/Library","/Applications","/bin","/sbin","/usr","/etc","/private","/var","/dev","/opt",paths.join(home,"Library"),paths.join(home,"Applications")];
    if(normalized.split("/").some(part=>part.endsWith(".app")))return true;
  }else{
    roots=["/bin","/sbin","/usr","/etc","/lib","/lib64","/boot","/dev","/proc","/sys","/var","/opt"];
  }
  return roots.some(root=>{
    const normalizedRoot=canonicalPath(root,platform).toLowerCase();
    return normalized===normalizedRoot||normalized.startsWith(normalizedRoot+paths.sep);
  });
}
module.exports={platformName,capabilities,startupAvailability,ollamaDownloadUrl,recycleTargetName,canonicalPath,sameLocalPath,isProtectedPath};
