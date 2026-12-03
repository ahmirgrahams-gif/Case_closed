"use strict";
const path=require("node:path");
const os=require("node:os");
const MAX_QUARANTINE_BYTES=128*1024*1024;
function canon(s){return path.resolve(String(s||"")).replace(/[\\/]+$/,"").toLowerCase();}
function isInside(parent,child){
 const base=canon(parent),file=canon(child);
 return file.startsWith(base+path.sep.toLowerCase());
}
function eligible(file,options={}){
 if(typeof file!=="string"||!path.isAbsolute(file))return {ok:false,reason:"Select an absolute file path."};
 const home=options.home||os.homedir();
 const allowed=(options.roots||["Downloads","Desktop","Documents"]).map(folder=>path.join(home,folder));
 if(!allowed.some(root=>isInside(root,file)))return {ok:false,reason:"Beta review vault accepts files from your Downloads, Desktop or Documents folders only."};
 return {ok:true};
}
function validId(id){return typeof id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);}
module.exports={MAX_QUARANTINE_BYTES,eligible,validId,isInside};
