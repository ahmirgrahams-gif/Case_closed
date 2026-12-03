(function(root,factory){"use strict";const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)root.CaseClosedDomain=api;})(typeof globalThis!=="undefined"?globalThis:null,function(){
"use strict";
function normalizeDomain(input){
 if(typeof input!=="string")throw new Error("Enter a domain name.");
 const trimmed=input.trim();
 if(!trimmed||trimmed.length>250)throw new Error("Enter a valid domain (for example: example.com).");
 let domain;
 try{domain=new URL(trimmed.includes("://")?trimmed:"https://"+trimmed).hostname.toLowerCase().replace(/\.$/,"");}
 catch{throw new Error("That does not look like a domain.");}
 if(domain==="localhost"||!domain.includes(".")||domain.length>253||/[^a-z0-9.-]/.test(domain)||domain.includes("..")||domain.startsWith("-")||domain.endsWith("-")||domain.split(".").some(p=>!p||p.length>63||p.startsWith("-")||p.endsWith("-"))||/^\d+\.\d+\.\d+\.\d+$/.test(domain))throw new Error("Enter a public domain, not a local address.");
 if(domain==="chrome.google.com"||domain==="microsoftedge.microsoft.com")throw new Error("Browser extension stores cannot be blocked here.");
 return domain;
}
function makeRule(domain,id){
 const d=normalizeDomain(domain);
 if(!Number.isInteger(id)||id<1000||id>999999)throw new Error("Invalid rule ID.");
 return {id,priority:2,action:{type:"redirect",redirect:{extensionPath:"/blocked.html"}},condition:{urlFilter:"||"+d+"^",resourceTypes:["main_frame"]}};
}
return {normalizeDomain,makeRule,normalize:normalizeDomain,rule:makeRule};
});
