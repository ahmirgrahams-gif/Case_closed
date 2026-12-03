"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const os=require("node:os");
const shield=require("../browser-extension/download-review.js");
const vault=require("../desktop/quarantine-policy.cjs");
test("browser reports unsafe-content verdict as evidence, not independent malware proof",()=>{
 const finding=shield.assess({id:25,filename:"C:\\Users\\Test\\download.exe",url:"https://downloads.example.com/a",danger:"content"},[]);
 assert.equal(finding.level,"high");
 assert.equal(finding.source,"Browser download safety classification");
 assert.equal(shield.shouldCancel(finding,false),false);
 assert.equal(shield.shouldCancel(finding,true),true);
});
test("cautious executable warning never silently cancels",()=>{
 const finding=shield.assess({id:4,filename:"new-tool.exe",url:"https://example.com/a",danger:"safe"},[]);
 assert.equal(finding.level,"review");
 assert.equal(shield.shouldCancel(finding,true),false);
});
test("blacklist matches a domain and its subdomains, not lookalike names",()=>{
 const list=["example.com"];
 assert.equal(shield.domainMatches("help.example.com",list),true);
 assert.equal(shield.domainMatches("notexample.com",list),false);
 assert.equal(shield.assess({id:5,url:"https://notexample.com/a",filename:"readme.txt",danger:"safe"},list),null);
});
test("download review does not mistake PDF or text files for malware",()=>{
 assert.equal(shield.assess({id:2,filename:"report.pdf",url:"https://example.com/report",danger:"safe"},[]),null);
});
test("quarantine policy restricts scope to explicit user document locations",()=>{
 const home=os.homedir();
 assert.equal(vault.eligible(path.join(home,"Downloads","example.exe"),{home}).ok,true);
 assert.equal(vault.eligible(path.join(home,"AppData","Roaming","app.exe"),{home}).ok,false);
 assert.equal(vault.eligible(path.join(home,"Downloads","..","AppData","evil.exe"),{home}).ok,false);
 assert.equal(vault.validId("898d11d4-a8a5-4f32-a962-9a69e586222d"),true);
 assert.equal(vault.validId("../../etc/passwd"),false);
});


const fileEvidence=require("../desktop/file-evidence.cjs");
test("Defender file-resource matching requires the actual file path, not a prefix",()=>{
 const target=require("node:path").join(require("node:os").homedir(),"Downloads","item.exe");
 assert.equal(fileEvidence.referencedByDefender(target,["file:_"+target]),true);
 assert.equal(fileEvidence.referencedByDefender(target,["file:_"+target+"-clean"]),false);
 assert.equal(fileEvidence.referencedByDefender(target,["webfile: "+target]),false);
});
test("publisher-signature explanations never equate signed or unsigned with safe or malicious",()=>{
 assert.match(fileEvidence.signatureExplanation({status:"Valid"}),/does not prove/);
 assert.match(fileEvidence.signatureExplanation({status:"NotSigned"}),/not proof of malware/);
});
