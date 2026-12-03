(function(root,factory){
 "use strict";const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.CaseClosedDownload=api;
})(typeof globalThis!=="undefined"?globalThis:null,function(){
"use strict";
const DANGER={
  file:"Browser flagged the filename or file type for caution.",
  url:"The browser considers the download URL unsafe.",
  content:"The browser detected unsafe download content.",
  host:"The browser considers the download host unsafe.",
  uncommon:"This download is uncommon; its reputation is uncertain.",
  unwanted:"The browser identified potentially unwanted software.",
  dangerous_file:"The browser flagged the file type.",
  dangerous_url:"The browser flagged the URL.",
  dangerous_content:"The browser flagged the content.",
  potentially_unwanted:"The browser flagged potentially unwanted software.",
  sensitiveContentBlock:"The browser blocked sensitive content.",
  deepScannedOpenedDangerous:"Browser scanning reported danger.",
  blockedScanFailed:"Browser could not finish the required safety check.",
  accepted:"A previous browser download danger warning was accepted by the user.",
  passwordProtected:"The browser could not fully inspect a password-protected download.",
  deepScannedFailed:"Browser deep scanning did not finish successfully.",
  blockedTooLarge:"The browser could not scan this download because it exceeded a size limit.",
  sensitiveContentWarning:"The browser raised a sensitive-content warning.",
  accountCompromise:"The browser raised an account-compromise warning."
};
const REVIEW_TYPES=new Set(["exe","msi","msp","msix","bat","cmd","ps1","vbs","js","jse","scr","dll","iso"]);
function domainOf(url){
 try{const u=new URL(String(url||""));return ["http:","https:"].includes(u.protocol)?u.hostname.toLowerCase():"";}catch{return "";}
}
function filenameOf(item){
 const v=String(item?.filename||"").replaceAll("\\","/").split("/").pop()||"Unnamed download";
 return v.slice(0,110);
}
function domainMatches(domain,list){
 return (list||[]).some(d=>domain===d||domain.endsWith("."+d));
}
function assess(item,blacklist=[]){
 const name=filenameOf(item),domain=domainOf(item?.url),danger=String(item?.danger||"");
 const blocked=domain&&domainMatches(domain,blacklist);
 const ext=name.includes(".")?name.split(".").pop().toLowerCase():"";
 const browserRisk=Object.prototype.hasOwnProperty.call(DANGER,danger);
 const reviewOnly=["uncommon","file","dangerous_file","accepted","passwordProtected","deepScannedFailed","blockedTooLarge","sensitiveContentWarning"];
 if(blocked)return {id:item.id,level:"high",origin:"User blacklist",name,domain,
   reason:"The download originated from a website on your personal blacklist. This is your rule, not proof the file contains malware.",
   browserDanger:danger,source:"User-controlled site block",canAutoCancel:true};
 if(browserRisk)return {id:item.id,level:reviewOnly.includes(danger)?"review":"high",
   origin:"Browser security signal",name,domain,reason:DANGER[danger],
   browserDanger:danger,source:"Browser download safety classification",canAutoCancel:!reviewOnly.includes(danger)};
 if(REVIEW_TYPES.has(ext))return {id:item.id,level:"review",origin:"File type",name,domain,
   reason:"This download is a script or executable type. That does not mean it is malicious; verify the publisher and expected source before opening.",
   browserDanger:danger,source:"Extension-based caution (not malware detection)",canAutoCancel:false};
 return null;
}
function shouldCancel(finding,optIn){
 return optIn===true&&Boolean(finding?.canAutoCancel)&&finding.level==="high";
}
return {assess,shouldCancel,domainOf,domainMatches,DANGER};
});