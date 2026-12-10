"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const {memoryCheck,cpuCheck,diskChecks,defenderCheck,firewallCheck,networkCheck,parseWindowsInfo}=require("../desktop/diagnostics.cjs");
test("memory check flags low free memory",()=>{
  assert.equal(memoryCheck(1,100,"win32").status,"attention");
  assert.equal(memoryCheck(80,100,"win32").status,"ok");
});
test("CPU check reports high utilization as attention",()=>{
  assert.equal(cpuCheck(94).status,"attention");
  assert.equal(cpuCheck(19).status,"ok");
});
test("disk checks keep local observations per volume",()=>{
  const d=diskChecks([{label:"C:",size:100,free:4},{label:"D:",size:100,free:50}]);
  assert.equal(d.length,2);
  assert.equal(d[0].status,"attention");assert.equal(d[1].status,"ok");
});
test("Defender inactive is not reported healthy",()=>{
  assert.equal(defenderCheck({available:true,antivirusEnabled:false,realtimeEnabled:false}).status,"attention");
  assert.equal(defenderCheck(null).status,"unknown");
  assert.equal(defenderCheck({available:true,antivirusEnabled:true,realtimeEnabled:true}).status,"ok");
});
test("firewall status respects individual profiles",()=>{
  assert.equal(firewallCheck([{name:"Public",enabled:true},{name:"Private",enabled:false}]).status,"attention");
});
test("Windows native JSON keeps enabled enum/string profiles on and unknown policy values unknown",()=>{
  for(const enabled of [true,1,"True","1"]){
    const native=parseWindowsInfo(JSON.stringify({Firewall:{Name:"Public",Enabled:enabled}}));
    assert.equal(firewallCheck(native.firewall).status,"ok");
    assert.equal(firewallCheck(native.firewall).evidence,"Public: on");
  }
  for(const enabled of [false,0,"False","0"]){
    const native=parseWindowsInfo(JSON.stringify({Firewall:{Name:"Private",Enabled:enabled}}));
    assert.equal(firewallCheck(native.firewall).status,"attention");
    assert.equal(firewallCheck(native.firewall).evidence,"Private: off");
  }
  for(const enabled of [null,2,"NotConfigured","unrecognized"]){
    const native=parseWindowsInfo(JSON.stringify({Firewall:[{Name:"Public",Enabled:true},{Name:"Domain",Enabled:enabled}]}));
    assert.equal(firewallCheck(native.firewall).status,"unknown");
    assert.equal(firewallCheck(native.firewall).evidence,"Public: on · Domain: unknown");
  }
});
test("an unknown firewall profile cannot hide another profile that explicitly reports disabled",()=>{
  const native=parseWindowsInfo(JSON.stringify({Firewall:[{Name:"Public",Enabled:"False"},{Name:"Domain",Enabled:"NotConfigured"}]}));
  const result=firewallCheck(native.firewall);
  assert.equal(result.status,"attention");
  assert.equal(result.evidence,"Public: off · Domain: unknown");
});
test("remote connectivity check not performed is explicitly unknown",()=>{
  assert.equal(networkCheck(null).status,"unknown");
  assert.equal(networkCheck({dns:false,https:true}).status,"attention");
  assert.equal(networkCheck({dns:true,https:true}).status,"ok");
});


test("Mac free-memory snapshot does not claim memory pressure from free bytes alone",()=>{
 const result=memoryCheck(1,100,"darwin");
 assert.equal(result.status,"unknown");
 assert.match(result.summary,/memory pressure was not measured/);
 assert.match(result.nextStep,/Activity Monitor/);
 assert.match(cpuCheck(94,"darwin").nextStep,/Activity Monitor/);
 assert.match(cpuCheck(94,"win32").nextStep,/Task Manager/);
});
