"use strict";
const path=require("node:path");
const os=require("node:os");
const {canonicalPath,isProtectedPath}=require("./platform-native.cjs");
const MAX_QUARANTINE_BYTES=128*1024*1024;
function isInside(parent,child,platform=process.platform){
 const paths=platform==="win32"?path.win32:path.posix;
 const base=canonicalPath(parent,platform),file=canonicalPath(child,platform);
 return file.startsWith(base+paths.sep);
}
function eligible(file,options={}){
 const platform=options.platform||process.platform;
 const paths=platform==="win32"?path.win32:path.posix;
 if(typeof file!=="string"||!paths.isAbsolute(file))return {ok:false,reason:"Select an absolute file path."};
 const home=options.home||os.homedir();
 if(isProtectedPath(file,{...options,home}))return {ok:false,reason:"System, application and application-bundle files cannot enter the review vault."};
 const allowed=(options.roots||["Downloads","Desktop","Documents"]).map(folder=>paths.join(home,folder));
 if(!allowed.some(root=>isInside(root,file,options.platform||process.platform)))return {ok:false,reason:"Beta review vault accepts files from your Downloads, Desktop or Documents folders only."};
 return {ok:true};
}
function validId(id){return typeof id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);}
module.exports={MAX_QUARANTINE_BYTES,eligible,validId,isInside};
