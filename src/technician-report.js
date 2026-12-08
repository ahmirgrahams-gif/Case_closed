(function(root,factory){
 "use strict";
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.CaseClosedTicket=api;
})(typeof globalThis!=="undefined"?globalThis:null,function(){
 "use strict";
 const clean=value=>String(value==null?"":value).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"").trim().slice(0,4000);
 const lines=(label,values)=>Array.isArray(values)&&values.length?
   [label,...values.map((x,i)=>"  "+(i+1)+". "+clean(x))]:[label,"  None recorded."];
 function fromInvestigation(session,report,checked=[],outcome="Still open - needs verification",meta={}){
   if(!session||!report||!Array.isArray(report.steps)||report.steps.length!==6)throw Error("Complete the investigation before making a technician ticket.");
   const evidence=(session.evidence||[]).filter(e=>e&&typeof e.title==="string").map(e=>({
     title:clean(e.title),status:clean(e.status||"unknown"),summary:clean(e.summary||""),
     evidence:clean(e.evidence||""),source:clean(e.source||"User report or device check")
   }));
   return {
     id:clean(meta.id||"CC-"+Date.now()),
     created:clean(meta.created||new Date().toISOString()),
     category:clean(session.profile?.name||"Computer troubleshooting"),
     symptom:clean(session.symptom),
     status:clean(outcome),
     analysisSource:clean(meta.analysisSource||"Offline guided rules"),
     questions:Object.entries(session.answers||{}).map(([key,value])=>clean(key.replace(/_/g," ")+": "+value)),
     possibilities:(report.alternatives||[report.hypothesis?.title, "An alternative cause is still possible"]).filter(Boolean).map(clean).slice(0,5),
     reasoning:clean(report.hypothesis?.reason||"No confirmed cause."),
     steps:report.steps.map(clean),
     verification:(report.verification||[]).map((task,i)=>({task:clean(task),checked:checked.includes(i)})),
     evidence,
     repeatScanSummary:clean(meta.repeatScanSummary||""),
     notes:clean(meta.notes||""),attemptedSteps:Array.isArray(meta.attemptedSteps)?meta.attemptedSteps.slice():[],
     caveat:"Observed OS measurements are separate from user-reported symptoms. Possible causes are not verified repairs. No automatic fixes were applied."
   };
 }
 function fromSavedCase(item){
   if(!item||!item.report)throw Error("No saved case details were found.");
   return {
     id:clean(item.ticketId||"CC-"+item.id),created:clean(item.created),category:clean(item.category),
     symptom:clean(item.report),status:clean(item.status),analysisSource:clean(item.analysisSource||"Unspecified"),
     questions:Array.isArray(item.findings)?item.findings.map(clean):[],
     possibilities:Array.isArray(item.possibilities)?item.possibilities.map(clean):[],
     reasoning:clean(item.reasoning||item.aiSummary||""),
     steps:Array.isArray(item.steps)?item.steps.map(clean):[],
     verification:Array.isArray(item.verification)?item.verification.map((task,i)=>({task:clean(task),checked:(item.verificationChecks||[]).includes(i)})):[],
     evidence:Array.isArray(item.evidence)?item.evidence:[],
     repeatScanSummary:clean(item.repeatScanSummary||""),notes:clean(item.notes||""),attemptedSteps:Array.isArray(item.attemptedSteps)?item.attemptedSteps.slice():[],
     caveat:"This report contains user-provided information and may include personal data. Causes are hypotheses, not validated diagnoses."
   };
 }
 function format(ticket){
   const t=ticket||{};
   const text=["CASE CLOSED AI - IT TECHNICIAN HANDOFF",
     "Ticket: "+clean(t.id),"Created: "+clean(t.created),"Status: "+clean(t.status),
     "Category: "+clean(t.category),"Analysis: "+clean(t.analysisSource),"",
     "REPORTED PROBLEM",clean(t.symptom),"",
     ...lines("DIAGNOSTIC ANSWERS",t.questions),"",
     ...lines("POSSIBLE CAUSES (NOT CONFIRMED)",t.possibilities),"",
     "REASONING",clean(t.reasoning),"",
     "SIX STAGES / TROUBLESHOOTING ACTIONS - IN ORDER",
     ...((t.steps||[]).length?t.steps.map((step,i)=>"  "+(i+1)+". "+(["Identify","Protect","Isolate","Test","Apply fix","Verify"][i]||"Investigate")+" ["+((t.attemptedSteps||[]).includes(i)?"TRIED":"NOT RECORDED AS TRIED")+"]: "+clean(step)):["  No actions recorded."]),"",
     "VERIFICATION CHECKLIST",
     ...((t.verification||[]).length?t.verification.map(v=>(v.checked?"  [x] ":"  [ ] ")+clean(v.task)):["  No verification recorded."]),"",
     "DEVICE EVIDENCE (READ-ONLY OS OBSERVATIONS)",
     ...((t.evidence||[]).length?t.evidence.map(e=>"  - "+clean(e.title)+" ["+clean(e.status)+"] "+clean(e.summary)+" | "+clean(e.evidence)+" | Source: "+clean(e.source)):["  None attached."]),"",
     "REPEAT SCAN",clean(t.repeatScanSummary||"Not run"),"",
     "TECHNICIAN NOTES",clean(t.notes||"None"),"",
     "SAFETY AND LIMITATIONS",clean(t.caveat||"Possible causes are not confirmed."),"",
     "Privacy: Review this report and remove names, credentials, IPs or other sensitive data before sharing."
   ];
   return text.join("\n")+"\n";
 }
 return {fromInvestigation,fromSavedCase,format};
});
