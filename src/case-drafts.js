(function(root,factory){
 "use strict";
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.CaseClosedDrafts=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 "use strict";
 const KEY='ccai-draft-v1',SCHEMA_VERSION=1;
 const stages=['identify','theory','test','plan','verify','document'];
 const clone=value=>JSON.parse(JSON.stringify(value));
 const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
 const text=value=>typeof value==='string'?value:'';
 const list=value=>Array.isArray(value)?value:[];
 function fail(message){throw new Error(message);}
 function isResolved(record){return record?.resolved===true||/^resolved\b/i.test(text(record?.status));}
 function hasContent(state){
  return !!(text(state?.symptom).trim()||list(state?.session?.answers).length||list(state?.evidence).length||
   list(state?.attemptedSteps).length||list(state?.verificationChecks).length||
   Object.values(state?.fields||{}).some(value=>typeof value==='string'&&value.trim()));
 }
 function create(state,now=new Date().toISOString()){
  const session=state.session;
  const snapshot={schemaVersion:SCHEMA_VERSION,caseId:text(state.caseId),created:text(state.created),updatedAt:now,
   sourceCaseId:state.sourceCaseId==null?null:text(state.sourceCaseId),symptom:text(state.symptom),
   session:session?{profileId:text(session.profile?.id),targetOS:text(session.profile?.targetOS||session.targetOS),
    answers:list(session.answerLog).map(answer=>({id:text(answer.id),value:text(answer.value),question:text(answer.question),answer:text(answer.answer)}))}:null,
   evidence:clone(list(state.evidence)),fields:clone(state.fields||{}),
   attemptedSteps:clone(list(state.attemptedSteps)),verificationChecks:clone(list(state.verificationChecks)),
   report:state.report?clone(state.report):null,followups:clone(list(state.followups)),
   liveResult:state.liveResult?clone(state.liveResult):null,analysisSource:text(state.analysisSource),
   repeatScan:state.repeatScan?clone(state.repeatScan):null,caseScanAt:state.caseScanAt||null,
   presentationMode:state.presentationMode===true,presentationStage:stages.includes(state.presentationStage)?state.presentationStage:'identify'};
  if(!snapshot.caseId||!snapshot.created)fail('This draft is missing its case identity.');
  if(!object(snapshot.fields)||!object(snapshot.fields.actionResults))fail('This draft has an invalid observation record.');
  return snapshot;
 }
 function read(storage){
  const raw=storage.getItem(KEY);
  if(raw===null)return {snapshot:null,raw:null,error:''};
  try{
   const snapshot=JSON.parse(raw);
   if(!object(snapshot)||snapshot.schemaVersion!==SCHEMA_VERSION)fail('This draft uses an unsupported format. Export or discard it; it has not been changed.');
   return {snapshot,raw,error:''};
  }catch(error){return {snapshot:null,raw,error:error instanceof SyntaxError?'The saved draft could not be read. Export it before discarding it.':error.message};}
 }
 function write(storage,state){
  const snapshot=create(state);
  storage.setItem(KEY,JSON.stringify(snapshot));
  return snapshot;
 }
 function remove(storage){storage.removeItem(KEY);}
 function restore(snapshot,engine){
  if(!object(snapshot)||snapshot.schemaVersion!==SCHEMA_VERSION)fail('This draft format is not supported. The original draft is unchanged.');
  if(!text(snapshot.caseId)||!text(snapshot.created)||typeof snapshot.symptom!=='string')fail('The saved draft is missing its case identity or reported problem.');
  if(snapshot.sourceCaseId!=null&&snapshot.sourceCaseId!==snapshot.caseId)fail('The saved draft does not match its original case identity.');
  if(!object(snapshot.fields)||!object(snapshot.fields.actionResults))fail('The saved observations are not in a supported format.');
  for(const name of ['theoryTestResult','planNotes','verificationNotes','openReason','notes']){
   if(snapshot.fields[name]!=null&&typeof snapshot.fields[name]!=='string')fail('A saved observation has an unsupported value.');
  }
  if(!Array.isArray(snapshot.evidence)||!Array.isArray(snapshot.attemptedSteps)||!Array.isArray(snapshot.verificationChecks))fail('The saved evidence or checklist is not in a supported format.');
  if(!Array.isArray(snapshot.followups)||snapshot.followups.some(item=>!object(item)||typeof item.question!=='string'||typeof item.answer!=='string'))fail('The saved follow-up answers are not readable.');
  if(snapshot.liveResult&&(!object(snapshot.liveResult)||(snapshot.liveResult.question&&(!Array.isArray(snapshot.liveResult.options)||snapshot.liveResult.options.some(value=>typeof value!=='string')))))fail('The saved AI explanation is not in a supported format.');
  let session=null;
  if(snapshot.session){
   if(!object(snapshot.session)||!Array.isArray(snapshot.session.answers))fail('The saved diagnostic answers are not readable.');
   session=engine.createSession(snapshot.symptom,clone(snapshot.evidence));
   // The engine may expose a shortened evidence view. Retain the exact recorded
   // observations, including measurement text and source IDs, in the case.
   session.evidence=clone(snapshot.evidence);
   if(session.profile.id!==snapshot.session.profileId||text(session.profile.targetOS||session.targetOS)!==text(snapshot.session.targetOS))
    fail('This guide has changed since the draft was recorded. Export the draft or start a new case; its observations have not been reinterpreted.');
   for(const entry of snapshot.session.answers){
    const question=engine.nextQuestion(session);
    const choice=question?.choices.find(item=>item.value===entry.value);
    if(!question||question.id!==entry.id||question.text!==entry.question||!choice||choice.label!==entry.answer)
     fail('A saved question or answer no longer matches this guide. The original record is unchanged; start a new investigation after exporting it.');
    engine.answer(session,question.id,choice.value);
   }
  }
  const report=snapshot.report;
  if(report&&(!object(report)||!object(report.hypothesis)||typeof report.hypothesis.title!=='string'||typeof report.hypothesis.reason!=='string'||!Array.isArray(report.steps)||report.steps.length!==6||!Array.isArray(report.verification)||!report.verification.length||
   report.steps.some(step=>typeof step!=='string'||!step.trim())||report.verification.some(task=>typeof task!=='string'||!task.trim())))
   fail('The saved action plan cannot be restored safely.');
  if(report&&(!session||engine.nextQuestion(session)))fail('The saved action plan is missing its completed diagnostic answers.');
  if(session&&!engine.nextQuestion(session)&&!report)fail('This completed draft is missing its original action plan.');
  if((snapshot.attemptedSteps.length||snapshot.verificationChecks.length)&&(!report||!session||engine.nextQuestion(session)))
   fail('Recorded actions are missing their original completed guide. They cannot be reassigned to new checks.');
  for(const [indices,limit] of [[snapshot.attemptedSteps,report?.steps.length||0],[snapshot.verificationChecks,report?.verification.length||0]])
   if(indices.some(index=>!Number.isInteger(index)||index<0||index>=limit))fail('A saved checklist selection is outside the original action plan.');
  for(const [key,value] of Object.entries(snapshot.fields.actionResults))
   if(!/^\d+$/.test(key)||typeof value!=='string'||!report||Number(key)>=report.steps.length)fail('An observed result cannot be matched to its original check.');
  return {...clone(snapshot),session,report:report?clone(report):null};
 }
 function fromSaved(record,engine){
  if(!object(record)||isResolved(record))fail('Resolved cases are read-only. Start a new case for a new problem.');
  const symptom=text(record.report||record.symptom);
  let session,followups=[],previous=record.resumeData;
  if(previous){
   if(previous.caseId!==String(record.id)||previous.created!==record.created)fail('The saved continuation data does not match this case. The original record is unchanged.');
   const restored=restore(previous,engine);
   session=restored.session;followups=list(restored.followups);
  }else{
   session=engine.createSession(symptom,clone(list(record.evidence)));
   const answers=list(record.answers);
   let used=0;
   for(;engine.nextQuestion(session)&&used<answers.length;used++){
    const question=engine.nextQuestion(session),entry=answers[used];
    const choice=question.choices.find(item=>item.label===entry?.answer);
    if(entry?.question!==question.text||!choice)fail('This older case does not retain compatible diagnostic answers. Its saved record is unchanged; export it and start a new case.');
    engine.answer(session,question.id,choice.value);
   }
   if(engine.nextQuestion(session))fail('This older case is missing the three diagnostic answers needed to continue safely. View or export the original and start a new case.');
   followups=answers.slice(used);
  }
  if(!session||engine.nextQuestion(session)||session.symptom!==symptom)fail('This saved case cannot be continued with its original diagnostic context.');
  if(!Array.isArray(record.steps)||!record.steps.length||!Array.isArray(record.verification)||!record.verification.length)
   fail('This older case is missing its original action or verification plan. It remains available for viewing and export.');
  const current=engine.explain(session);
  const report={...current,hypothesis:{title:text(record.likelyCause)||current.hypothesis.title,reason:text(record.reasoning)||current.hypothesis.reason},
   summary:text(record.aiSummary)||current.summary,steps:clone(record.steps),verification:clone(record.verification),
   theoryTest:text(record.theoryTest)||current.theoryTest,prevention:text(record.prevention)||current.prevention,
   alternatives:clone(list(record.possibilities))};
  const snapshot=create({caseId:String(record.id),created:text(record.created),sourceCaseId:String(record.id),symptom,session,
   evidence:previous?.evidence||list(record.evidence),fields:{actionResults:record.actionResults||{},theoryTestResult:text(record.theoryTestResult),
    planNotes:text(record.planNotes),verificationNotes:text(record.verificationNotes),openReason:text(record.openReason),notes:text(record.notes)},
   attemptedSteps:list(record.attemptedSteps),verificationChecks:list(record.verificationChecks),report,followups,
   liveResult:previous?.liveResult||null,analysisSource:text(record.analysisSource),
   repeatScan:record.repeatScanSummary?{summary:record.repeatScanSummary}:null,caseScanAt:previous?.caseScanAt||null,
   presentationMode:false,presentationStage:'document'});
  restore(snapshot,engine);
  return snapshot;
 }
 return {KEY,SCHEMA_VERSION,create,read,write,remove,restore,fromSaved,hasContent,isResolved};
});
