(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CaseClosedWorkflow=api;
})(typeof globalThis!=="undefined"?globalThis:null,function(){
  "use strict";
  const STAGES=Object.freeze([
    {id:"identify",title:"Identify the problem"},
    {id:"theory",title:"Establish a theory of probable cause"},
    {id:"test",title:"Test the theory to determine the cause"},
    {id:"plan",title:"Establish a plan of action and implement the solution"},
    {id:"verify",title:"Verify full system functionality and implement preventive measures, if applicable"},
    {id:"document",title:"Document findings, actions, and outcomes"}
  ].map(stage=>Object.freeze(stage)));
  const clean=value=>String(value==null?"":value).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"").trim().slice(0,4000);
  const recorded=value=>typeof value==="string"&&clean(value).length>0;
  const humanize=value=>clean(value).replace(/[_-]+/g," ").replace(/\b(ram|ssd|hdd|bios|uefi|post|usb|nvme|pc)\b/gi,word=>word.toUpperCase());

  function collectAnswers(session={},followups=[]){
    const log=Array.isArray(session.answerLog)?session.answerLog:[];
    const answers=[],loggedIds=new Set();
    for(const item of log){
      if(!item||typeof item!=="object")continue;
      const question=clean(item.question),answer=clean(item.answer??item.value);
      if(!question||!answer)continue;
      answers.push({question,answer});
      if(item.id!=null)loggedIds.add(String(item.id));
    }
    // Older cases did not retain the question/choice labels. Say so instead of
    // inventing the original question from an internal key.
    if(!answers.length||loggedIds.size){
      for(const [id,value] of Object.entries(session.answers||{})){
        if(loggedIds.has(id))continue;
        answers.push({question:"Legacy answer (original wording unavailable): "+humanize(id),answer:humanize(value)});
      }
    }
    for(const item of Array.isArray(followups)?followups:[]){
      if(!item||typeof item!=="object")continue;
      const question=clean(item.question||item.text),answer=clean(item.answer??item.value);
      if(question&&answer)answers.push({question,answer});
    }
    return answers;
  }

  function validateOutcome(input={}){
    const errors=[];
    const attempted=Array.isArray(input.attemptedSteps)?input.attemptedSteps:[];
    const steps=Array.isArray(input.steps)?input.steps:null;
    const results=input.actionResults&&typeof input.actionResults==="object"&&!Array.isArray(input.actionResults)?input.actionResults:{};
    if(input.attemptedSteps!=null&&!Array.isArray(input.attemptedSteps))errors.push("The attempted-check list is invalid.");
    const validAttempts=[];
    for(const index of new Set(attempted)){
      if(!Number.isInteger(index)||index<0||(steps&&index>=steps.length)){
        errors.push("An attempted check is outside this investigation's action list.");
        continue;
      }
      validAttempts.push(index);
      if(!recorded(results[String(index)]))errors.push("Record the observed result for attempted check "+(index+1)+".");
    }
    if(input.resolved){
      const verification=Array.isArray(input.verification)?input.verification:[];
      const checked=Array.isArray(input.verificationChecks)?input.verificationChecks:[];
      if(!verification.length||verification.some(task=>!clean(typeof task==="object"?task?.task:task))){
        errors.push("A verification checklist is required before resolving a case.");
      }else if(verification.some((_,index)=>!checked.includes(index))){
        errors.push("Complete every verification check before resolving the case.");
      }
      if(checked.some(index=>!Number.isInteger(index)||index<0||index>=verification.length))errors.push("A verification selection is outside this case's checklist.");
      if(!recorded(input.verificationNotes))errors.push("Describe the observed retest that confirms the original problem is fixed.");
      if(!validAttempts.length)errors.push("Record at least one action you actually tried before resolving the case.");
      if(!recorded(input.theoryTestResult))errors.push("Record the result of testing the probable-cause theory.");
      if(!recorded(input.planNotes))errors.push("Record the plan and the fix you actually implemented.");
    }else if(!recorded(input.openReason)){
      errors.push("Explain why the case is still open or what needs to happen next.");
    }
    return {valid:errors.length===0,errors:[...new Set(errors)]};
  }

  function makeStages(session={},report={},meta={}){
    const entry=(label,value,fallback="Not recorded.")=>({label,value:clean(value)||fallback});
    const answers=collectAnswers(session,meta.followups);
    const steps=Array.isArray(report.steps)?report.steps:[];
    const attempted=Array.isArray(meta.attemptedSteps)?meta.attemptedSteps:[];
    const actionResults=meta.actionResults&&typeof meta.actionResults==="object"?meta.actionResults:{};
    const verification=Array.isArray(report.verification)?report.verification:[];
    const checked=Array.isArray(meta.verificationChecks)?meta.verificationChecks:[];
    const status=clean(meta.status||meta.outcome)||(meta.resolved?"Resolved — user-reported verification":"Still open — not yet saved");
    const resolved=typeof meta.resolved==="boolean"?meta.resolved:/^resolved\b/i.test(status);
    const observations=(Array.isArray(session.evidence)?session.evidence:[]).filter(e=>e&&e.title).map(e=>
      entry("Attached observation",[e.title,e.summary,e.evidence,e.source?"Source: "+e.source:""].map(clean).filter(Boolean).join(" | ")));
    const attempts=[...new Set(attempted)].filter(index=>Number.isInteger(index)&&index>=0&&index<steps.length).map(index=>
      entry("Check "+(index+1)+" actually tried",clean(steps[index])+"\nObserved result: "+(clean(actionResults[String(index)])||"Not recorded.")));
    const entries=[
      [entry("Reported problem",session.symptom),...answers.map(answer=>entry(answer.question,answer.answer)),...observations],
      [entry("Likely cause (unconfirmed)",report.likelyCause||report.hypothesis?.title),entry("Reasoning",report.hypothesis?.reason||report.reasoning),entry("Other possible causes",(report.alternatives||report.possibilities||[]).map(clean).filter(Boolean).join("\n"))],
      [entry("Suggested theory test",report.theoryTest,"Choose a safe check that can distinguish the probable cause from its alternatives."),entry("Observed theory-test result",meta.theoryTestResult)],
      [entry("Plan and implemented fix",meta.planNotes),...(attempts.length?attempts:[entry("Actions actually tried","No actions recorded as tried.")])],
      [entry("Verification checklist",verification.map((task,index)=>((checked.includes(index)||(typeof task==="object"&&task?.checked))?"[x] ":"[ ] ")+clean(typeof task==="object"?task?.task:task)).join("\n"),"No verification tasks recorded."),entry("Observed retest",meta.verificationNotes),entry("Suggested preventive measure",report.prevention,"Not recorded or not applicable.")],
      [entry("Outcome",status),...(resolved?[]:[entry("Why still open / next action",meta.openReason)]),entry("Technician notes",meta.notes,"No additional notes.")]
    ];
    return STAGES.map((stage,index)=>({id:stage.id,title:stage.title,entries:entries[index]}));
  }

  return {STAGES,collectAnswers,validateOutcome,makeStages};
});
