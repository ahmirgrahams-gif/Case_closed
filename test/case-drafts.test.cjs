'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const drafts=require('../src/case-drafts.js');
const workflow=require('../src/case-workflow.js');
const tickets=require('../src/technician-report.js');
const engine=require('../src/hardware-investigation.js')(require('../src/problem-analysis.js')(require('../src/offline-investigator.js')));
const copy=value=>JSON.parse(JSON.stringify(value));
function specimen(count=3){
 const evidence=[{id:'memory',title:'Observed memory',summary:'Synthetic OS observation',status:'ok',source:'OS memory',evidence:'35% available; sample timestamp retained'}];
 const session=engine.createSession('Monitor says no signal',evidence);
 session.evidence=copy(evidence);
 for(const value of ['yes','yes','cable'].slice(0,count))engine.answer(session,engine.nextQuestion(session).id,value);
 return {caseId:'CC-existing-identity',created:'2026-12-10T20:30:00.000Z',sourceCaseId:null,
  symptom:session.symptom,session,evidence,fields:{actionResults:count===3?{0:'Only the replacement cable showed the desktop.'}:{},
   theoryTestResult:count===3?'Changed only the cable.':'',planNotes:'',verificationNotes:'',openReason:'Waiting for a restart test.',notes:'Original technician note.'},
  attemptedSteps:count===3?[0]:[],verificationChecks:[],report:count===3?engine.explain(session):null,
  followups:[],analysisSource:'Offline guided rules',repeatScan:null,caseScanAt:'2026-12-10T20:30:10.000Z',presentationMode:true,presentationStage:count===3?'plan':'identify'};
}
function savedOpen(state=specimen()){
 const report=state.report;
 const ticket=tickets.fromInvestigation(state.session,report,[], 'Still open · needs further investigation',{
  id:state.caseId,created:state.created,...state.fields,notes:state.fields.notes,attemptedSteps:state.attemptedSteps});
 return {id:ticket.id,created:ticket.created,category:ticket.category,report:ticket.symptom,status:ticket.status,resolved:false,
  answers:ticket.answers,steps:ticket.steps,attemptedSteps:ticket.attemptedSteps,actionResults:ticket.actionResults,
  verification:ticket.verification.map(item=>item.task),verificationChecks:[],theoryTestResult:ticket.theoryTestResult,
  planNotes:ticket.planNotes,verificationNotes:ticket.verificationNotes,openReason:ticket.openReason,notes:ticket.notes,
  evidence:ticket.evidence,likelyCause:ticket.likelyCause,reasoning:ticket.reasoning,stages:ticket.stages,
  analysisSource:ticket.analysisSource,theoryTest:ticket.theoryTest,prevention:ticket.prevention};
}
function memoryStorage(){const data=new Map();return {data,getItem:key=>data.has(key)?data.get(key):null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)};}

test('draft replay preserves exact intake answers, evidence, identity, observations and presentation stage',()=>{
 const state=specimen(),snapshot=drafts.create(state),before=copy(snapshot),restored=drafts.restore(snapshot,engine);
 assert.equal(restored.caseId,state.caseId);assert.equal(restored.created,state.created);
 assert.deepEqual(restored.session.answerLog,state.session.answerLog);
 assert.deepEqual(restored.session.evidence,state.evidence);
 assert.equal(restored.fields.actionResults[0],state.fields.actionResults[0]);
 assert.deepEqual(restored.verificationChecks,[]);
 assert.equal(restored.presentationMode,true);assert.equal(restored.presentationStage,'plan');
 assert.deepEqual(snapshot,before,'restoring must not mutate the stored snapshot');
});
test('a partial question sequence resumes at the next unanswered question without inventing observations',()=>{
 const state=specimen(1),restored=drafts.restore(drafts.create(state),engine);
 assert.equal(engine.nextQuestion(restored.session).id,engine.nextQuestion(state.session).id);
 assert.equal(restored.session.answerLog.length,1);
 assert.deepEqual(restored.attemptedSteps,[]);assert.deepEqual(restored.fields.actionResults,{});assert.equal(restored.report,null);
});
test('a short typed intake survives without requiring a complete diagnostic session',()=>{
 const state={...specimen(0),symptom:'My',session:null,evidence:[]};
 const restored=drafts.restore(drafts.create(state),engine);
 assert.equal(restored.symptom,'My');assert.equal(restored.session,null);
});
test('legacy readable three-answer records recover only exact current question and choice matches',()=>{
 const saved=savedOpen(),before=copy(saved),snapshot=drafts.fromSaved(saved,engine),restored=drafts.restore(snapshot,engine);
 assert.equal(restored.sourceCaseId,saved.id);assert.equal(restored.caseId,saved.id);assert.equal(restored.created,saved.created);
 assert.deepEqual(workflow.collectAnswers(restored.session),saved.answers);
 assert.deepEqual(restored.report.steps,saved.steps);assert.equal(restored.fields.openReason,saved.openReason);
 assert.deepEqual(saved,before,'preparing continuation must leave the saved record untouched');
 const incompatible=copy(saved);incompatible.answers[1].answer='An answer from an older, different guide';
 assert.throws(()=>drafts.fromSaved(incompatible,engine),/older case|compatible/);
});
test('new saved continuation keeps raw evidence and refuses resolved records',()=>{
 const state=specimen(),saved={...savedOpen(state),resumeData:drafts.create(state)};
 const restored=drafts.restore(drafts.fromSaved(saved,engine),engine);
 assert.deepEqual(restored.evidence,state.evidence);assert.equal(restored.session.evidence[0].id,'memory');
 assert.throws(()=>drafts.fromSaved({...saved,resolved:true},engine),/read-only/);
});
test('changed guide identities, answer values and checklist indices refuse restoration instead of remapping evidence',()=>{
 for(const change of [
  value=>{value.session.profileId='different-guide';},
  value=>{value.session.targetOS='a-different-target';},
  value=>{value.session.answers[0].value='invalid-choice';},
  value=>{value.attemptedSteps=[6];},
  value=>{value.sourceCaseId='another-saved-case';},
  value=>{value.report.hypothesis=null;},
  value=>{value.liveResult={question:'Unusable follow-up',options:null};}
 ]){const value=drafts.create(specimen());change(value);assert.throws(()=>drafts.restore(value,engine));}
});
test('unreadable or unsupported draft bytes are retained for recovery export',()=>{
 const storage=memoryStorage();storage.setItem(drafts.KEY,'{broken');
 let read=drafts.read(storage);assert.equal(read.snapshot,null);assert.equal(read.raw,'{broken');assert.match(read.error,/could not be read/);
 storage.setItem(drafts.KEY,JSON.stringify({schemaVersion:99,symptom:'Older draft'}));
 read=drafts.read(storage);assert.equal(read.snapshot,null);assert.match(read.error,/unsupported format/);
 assert.equal(storage.getItem(drafts.KEY),read.raw);
});
test('a failed write leaves the previous durable draft intact and a successful clear removes the key',()=>{
 const storage=memoryStorage(),state=specimen();drafts.write(storage,state);const before=storage.getItem(drafts.KEY);
 storage.setItem=()=>{throw Error('Quota exceeded');};
 state.fields.notes='Newer observation still held in memory.';
 assert.throws(()=>drafts.write(storage,state),/Quota/);assert.equal(storage.getItem(drafts.KEY),before);
 assert.equal(drafts.create(state).fields.notes,state.fields.notes,'memory export can retain the failed write');
 drafts.remove(storage);assert.equal(storage.getItem(drafts.KEY),null);
});
