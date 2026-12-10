(function(root,factory){
  "use strict";
  const workflow=typeof module==="object"&&module.exports?require("./case-workflow.js"):root?.CaseClosedWorkflow;
  const api=factory(workflow);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CaseClosedTicket=api;
})(typeof globalThis!=="undefined"?globalThis:null,function(workflow){
  "use strict";
  const clean=value=>String(value==null?"":value).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"").trim().slice(0,4000);
  const array=value=>Array.isArray(value)?value:[];
  const lines=(label,values)=>array(values).length?[label,...values.map((value,index)=>"  "+(index+1)+". "+clean(value))]:[label,"  None recorded."];
  const attempts=(values,stepCount)=>[...new Set(array(values))].filter(index=>Number.isInteger(index)&&index>=0&&index<stepCount);
  const results=(values,stepCount)=>Object.fromEntries(Object.entries(values&&typeof values==="object"?values:{}).filter(([key])=>/^(0|[1-9][0-9]*)$/.test(key)&&Number(key)<stepCount).map(([key,value])=>[key,clean(value)]));
  const evidence=values=>array(values).filter(item=>item&&typeof item.title==="string").map(item=>({
    title:clean(item.title),status:clean(item.status||"unknown"),summary:clean(item.summary),
    evidence:clean(item.evidence),source:clean(item.source||"User report or device check")
  }));
  const verification=(values,checked)=>array(values).map((value,index)=>({
    task:clean(value&&typeof value==="object"?value.task:value),
    checked:array(checked).includes(index)||Boolean(value&&typeof value==="object"&&value.checked===true)
  }));
  const readableQuestions=answers=>answers.map(item=>item.question+": "+item.answer);
  function requireWorkflow(){
    if(!workflow)throw Error("The case workflow could not be loaded. Reload the application before exporting a ticket.");
  }
  function fromInvestigation(session,report,checked=[],outcome="Still open - needs verification",meta={}){
    requireWorkflow();
    if(!session||!report||report.pendingQuestions||!Array.isArray(report.steps)||report.steps.length!==6||report.steps.some(step=>!clean(step))){
      throw Error("Complete the investigation before making a technician ticket.");
    }
    const answers=workflow.collectAnswers(session,meta.followups);
    const resolved=typeof meta.resolved==="boolean"?meta.resolved:/^resolved\b/i.test(clean(outcome));
    const ticket={
      id:clean(meta.id||"CC-"+Date.now()),created:clean(meta.created||new Date().toISOString()),
      category:clean(session.profile?.name||"Computer troubleshooting"),symptom:clean(session.symptom),
      status:clean(outcome),resolved,analysisSource:clean(meta.analysisSource||"Offline guided rules"),
      answers,questions:readableQuestions(answers),
      likelyCause:clean(report.likelyCause||report.hypothesis?.title||"Not established"),
      possibilities:array(report.alternatives||[report.hypothesis?.title,"An alternative cause is still possible"]).filter(Boolean).map(clean).slice(0,5),
      reasoning:clean(report.hypothesis?.reason||"No confirmed cause."),
      theoryTest:clean(report.theoryTest),theoryTestResult:clean(meta.theoryTestResult),
      planNotes:clean(meta.planNotes),steps:report.steps.map(clean),
      attemptedSteps:attempts(meta.attemptedSteps,report.steps.length),actionResults:results(meta.actionResults,report.steps.length),
      verification:verification(report.verification,checked),verificationNotes:clean(meta.verificationNotes),
      prevention:clean(report.prevention),openReason:clean(meta.openReason),
      evidence:evidence(session.evidence),repeatScanSummary:clean(meta.repeatScanSummary),notes:clean(meta.notes),
      caveat:"Observed OS measurements are separate from user-reported symptoms. Possible causes are hypotheses. Verification records what the user reported observing; it is not independent proof of a hardware repair. No automatic fixes were applied."
    };
    ticket.stages=workflow.makeStages(session,report,{...meta,status:ticket.status,resolved,verificationChecks:checked});
    return ticket;
  }
  function fromSavedCase(item){
    requireWorkflow();
    if(!item||!clean(item.report||item.symptom))throw Error("No saved case details were found.");
    const storedAnswers=item.answers||item.diagnosticAnswers||item.answerLog;
    let answers;
    if(Array.isArray(storedAnswers))answers=workflow.collectAnswers({answerLog:storedAnswers});
    else if(storedAnswers&&typeof storedAnswers==="object")answers=workflow.collectAnswers({answers:storedAnswers});
    else answers=array(item.findings).map(value=>({question:"Legacy answer record (original wording unavailable)",answer:clean(value)}));
    const steps=array(item.steps).map(clean);
    const resolved=typeof item.resolved==="boolean"?item.resolved:/^resolved\b/i.test(clean(item.status));
    const ticket={
      id:clean(item.ticketId||"CC-"+item.id),created:clean(item.created),category:clean(item.category),
      symptom:clean(item.report||item.symptom),status:clean(item.status||"Status not recorded"),resolved,
      analysisSource:clean(item.analysisSource||"Unspecified"),answers,questions:readableQuestions(answers),
      likelyCause:clean(item.likelyCause||item.hypothesis?.title||"Not recorded in this saved case"),
      possibilities:array(item.possibilities).map(clean),reasoning:clean(item.reasoning||item.aiSummary),
      theoryTest:clean(item.theoryTest),theoryTestResult:clean(item.theoryTestResult),planNotes:clean(item.planNotes),
      steps,attemptedSteps:attempts(item.attemptedSteps,steps.length),actionResults:results(item.actionResults,steps.length),
      verification:verification(item.verification,item.verificationChecks),verificationNotes:clean(item.verificationNotes),
      prevention:clean(item.prevention),openReason:clean(item.openReason),
      evidence:evidence(item.evidence),repeatScanSummary:clean(item.repeatScanSummary),notes:clean(item.notes),
      caveat:"This report contains user-provided information and may include personal data. Causes are hypotheses. Older cases can have missing action results or original answer wording; no missing observations have been inferred."
    };
    const validStoredStages=Array.isArray(item.stages)&&item.stages.length===workflow.STAGES.length&&item.stages.every((stage,index)=>stage?.id===workflow.STAGES[index].id&&Array.isArray(stage.entries));
    ticket.stages=validStoredStages?item.stages.map((stage,index)=>({
      id:workflow.STAGES[index].id,title:workflow.STAGES[index].title,
      entries:stage.entries.filter(entry=>entry&&typeof entry==="object").map(entry=>({label:clean(entry.label),value:clean(entry.value)}))
    })):workflow.makeStages({symptom:ticket.symptom,answerLog:answers,evidence:ticket.evidence},{
      steps,verification:ticket.verification,hypothesis:{title:ticket.likelyCause,reason:ticket.reasoning},
      alternatives:ticket.possibilities,theoryTest:ticket.theoryTest,prevention:ticket.prevention
    },{...ticket,verificationChecks:ticket.verification.flatMap((task,index)=>task.checked?[index]:[])});
    return ticket;
  }
  function format(ticket){
    const t=ticket||{};
    const stageLines=array(t.stages).flatMap((stage,index)=>[
      "  "+(index+1)+". "+clean(stage.title),
      ...array(stage.entries).map(entry=>"     "+clean(entry.label)+": "+clean(entry.value).replace(/\n/g,"\n       "))
    ]);
    const actionLines=array(t.steps).flatMap((step,index)=>{
      const attempted=array(t.attemptedSteps).includes(index);
      return ["  "+(index+1)+". ["+(attempted?"TRIED":"NOT RECORDED AS TRIED")+"]: "+clean(step),
        ...(attempted?["     Observed result: "+(clean(t.actionResults?.[String(index)])||"Not recorded.")]:[])];
    });
    const text=["CASE CLOSED AI - IT TECHNICIAN HANDOFF",
      "Ticket: "+clean(t.id),"Created: "+clean(t.created),"Status: "+clean(t.status),
      "Category: "+clean(t.category),"Analysis: "+clean(t.analysisSource),"",
      "REPORTED PROBLEM",clean(t.symptom),"",
      ...lines("DIAGNOSTIC ANSWERS",t.questions),"",
      "LIKELY CAUSE (UNCONFIRMED)",clean(t.likelyCause||"Not recorded"),"",
      ...lines("POSSIBLE CAUSES (NOT CONFIRMED)",t.possibilities),"",
      "REASONING",clean(t.reasoning),"",
      "WORKFLOW STAGES (STANDARD SIX-STEP METHOD)",...(stageLines.length?stageLines:["  Stage records unavailable."]),"",
      (array(t.steps).length===6?"SIX SUGGESTED CHECKS / ":"SUGGESTED CHECKS / ")+"TROUBLESHOOTING ACTIONS - IN ORDER",
      ...(actionLines.length?actionLines:["  No actions recorded."]),"",
      "VERIFICATION CHECKLIST",
      ...(array(t.verification).length?t.verification.map(value=>(value.checked?"  [x] ":"  [ ] ")+clean(value.task)):["  No verification recorded."]),"",
      "OBSERVED VERIFICATION / RETEST",clean(t.verificationNotes||"Not recorded."),"",
      ...(!t.resolved||t.openReason?[t.resolved?"PREVIOUS OPEN REASON (CASE NOW RESOLVED)":"WHY THE CASE IS STILL OPEN / NEXT ACTION",clean(t.openReason||"Not recorded in this case."),""]:[]),
      "DEVICE EVIDENCE (READ-ONLY OS OBSERVATIONS)",
      ...(array(t.evidence).length?t.evidence.map(item=>"  - "+clean(item.title)+" ["+clean(item.status)+"] "+clean(item.summary)+" | "+clean(item.evidence)+" | Source: "+clean(item.source)):["  None attached."]),"",
      "REPEAT SCAN",clean(t.repeatScanSummary||"Not run"),"",
      "TECHNICIAN NOTES",clean(t.notes||"None"),"",
      "SAFETY AND LIMITATIONS",clean(t.caveat||"Possible causes are not confirmed."),"",
      "Privacy: Review this report and remove names, credentials, IPs or other sensitive data before sharing."
    ];
    return text.join("\n")+"\n";
  }
  return {fromInvestigation,fromSavedCase,format};
});
