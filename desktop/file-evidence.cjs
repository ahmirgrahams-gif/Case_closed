"use strict";
const path=require("node:path");
function normalizeFileResource(resource){
 const raw=String(resource||"").trim();
 if(!/^file:/i.test(raw))return null;
 const name=raw.replace(/^file:\s*_?/i,"").replace(/^["']|["']$/g,"").trim();
 if(!name||!path.isAbsolute(name))return null;
 return path.resolve(name).toLowerCase();
}
function referencedByDefender(filename,resources=[]){
 const target=path.resolve(filename).toLowerCase();
 return (Array.isArray(resources)?resources:[]).some(r=>normalizeFileResource(r)===target);
}
function signatureExplanation(signature,platform=process.platform){
 if(!signature)return platform==="win32"?"Windows publisher-signature check unavailable.":platform==="darwin"?"macOS code-signature validation is not performed by this build. A file hash or filename does not establish safety.":"Publisher-signature validation is not performed on this platform by this build.";
 switch(signature.status){
  case "Valid":return "Windows validated this file's publisher signature. A valid signature does not prove that its behavior is safe.";
  case "NotSigned":return "No valid Authenticode publisher signature was found. Many legitimate files are unsigned; this is not proof of malware.";
  case "HashMismatch":return "Windows reports a signature hash mismatch. Do not run this file before reviewing it with Windows Security.";
  case "NotTrusted":return "Windows does not trust the presented signer. Verify the publisher and review this file before running it.";
  default:return "Publisher signature could not be verified ("+String(signature.status||"unknown").slice(0,60)+").";
 }
}
module.exports={normalizeFileResource,referencedByDefender,signatureExplanation};
