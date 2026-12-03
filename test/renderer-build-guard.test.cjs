"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");

test("the actual app entrypoint's inline UI script must parse, preventing all buttons from silently breaking",()=>{
  const content=fs.readFileSync(path.join(root,"index.html"),"utf8");
  const start=content.lastIndexOf("<script>");
  const end=content.lastIndexOf("</script>");
  assert.ok(start>=0&&end>start,"Main UI script not found");
  const script=content.slice(start+"<script>".length,end);
  assert.doesNotThrow(()=>new vm.Script(script,{filename:"index.html:inline"}));
});
test("the desktop loads its actual evidence and support-scope scripts under local-file CSP",()=>{
  const content=fs.readFileSync(path.join(root,"index.html"),"utf8");
  for(const source of ["src/offline-investigator.js","src/problem-analysis.js","src/support-scope.js"]){
    assert.ok(content.includes('<script src="'+source+'"></script>'),"Missing script: "+source);
    const full=path.join(root,source);
    assert.ok(fs.existsSync(full),"Missing actual file: "+source);
    assert.doesNotThrow(()=>new vm.Script(fs.readFileSync(full,"utf8"),{filename:source}));
  }
  assert.match(content,/window\.CaseClosedScope\.assessScope\(|scope\.assessScope\(/);
  assert.ok(!content.includes('import("./src/support-scope.mjs")'),"Blocked dynamic import was reintroduced");
});
test("Windows builds include a real unpacked browser add-on and standalone website preview",()=>{
  const pkg=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
  assert.ok(pkg.build.extraResources?.some(x=>x.from==="browser-extension"&&x.to==="case-closed-shield"));
  assert.ok(pkg.build.extraResources?.some(x=>x.from==="site"&&x.to==="website-preview"));
  const manifest=JSON.parse(fs.readFileSync(path.join(root,"browser-extension/manifest.json"),"utf8"));
  assert.equal(manifest.manifest_version,3);
  assert.ok(fs.existsSync(path.join(root,"site/index.html")));
});
