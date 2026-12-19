"use strict";
const assert=require("node:assert/strict"),v3=require("../scripts/requirement-v3.cjs"),v2=require("../scripts/requirement-v2.cjs"),g=require("../scripts/greenfield.cjs"),inbox=require("../scripts/validate-approved-inbox.cjs"),atlas=require("../docs/greenfield.js"),viewer=require("../docs/requirements.js");
const snapshot=require("./fixtures/knowledge-rev4.json"),original=require("../templates/requirement.v2.draft.json"),{sourceRepository,sourceCommit,...rest}=original;
const d={...rest,id:"REQ-98765432-4321-4321-8321-cba987654322",schemaVersion:"3.0",projectName:"Existing project"},sha=d.knowledgeCommit,at="2026-12-12T00:00:00Z";
const validate=x=>v3.validate(x,snapshot,sha),approve=x=>v3.approve(x,snapshot,sha,validate(x).approvalStatement,at),item=x=>[v3.expectedPath(x),Buffer.from(v2.canonical(x)+"\n")],resolve=()=>snapshot;
const a=approve(d),fresh={...d,id:"REQ-98765432-4321-4321-8321-cba987654323",projectId:"new-app",projectName:"New App",newModules:[...d.impactedModules]},b=approve(fresh);
assert.equal(inbox.validateEntries([item(a),item(b)],resolve),2);
assert.throws(()=>validate({...d,sourceCommit}));assert.throws(()=>validate({...d,executionEligible:false}));assert.throws(()=>validate({...fresh,newModules:[]}));assert.throws(()=>validate({...a,title:"Tampered"}));assert.throws(()=>v3.approve(d,snapshot,sha,"APPROVE",at));assert.throws(()=>validate({...d,tasks:d.tasks.map((t,i)=>i===0?{...t,dependsOn:[t.id]}:t)}));
const oldDraft={...fresh,schemaVersion:"greenfield-1.0",executionEligible:false},old=g.approve(oldDraft,snapshot,sha,g.validate(oldDraft,snapshot,sha).approvalStatement,at),oldItem=[g.expectedPath(old),Buffer.from(v2.canonical(old)+"\n")],next=approve({...fresh,version:2,supersedes:1});
assert.equal(inbox.validateEntries([oldItem,item(next)],resolve),2);assert.throws(()=>inbox.validateEntries([oldItem,item(b)],resolve));
assert.throws(()=>inbox.checkNewContracts([{status:"A",path:oldItem[0]}],()=>oldItem[1]));inbox.checkNewContracts([{status:"A",path:item(b)[0]}],()=>item(b)[1]);
const entry={path:item(b)[0],type:"blob",size:item(b)[1].length},record=atlas.summarize(b,atlas.rows([entry])[0],sha);assert.equal(atlas.group([record])[0].projectId,"new-app");assert.equal(viewer.summarize(b,viewer.projectRows([entry],"new-app")[0],sha).id,b.id);
// Historical pin is immutable. A later observation is not a replacement snapshot.
const laterSha="a".repeat(40),laterSnapshot={...snapshot,revision:snapshot.revision+1};
assert.equal(v3.validate(a,snapshot,sha).payloadHash,a.payloadHash);
assert.throws(()=>v3.validate(a,laterSnapshot,laterSha),/Knowledge snapshot mismatch/);
const repinned={...d,knowledgeCommit:laterSha,knowledgeRevision:laterSnapshot.revision};
const newer=v3.validate(repinned,laterSnapshot,laterSha);
assert.notEqual(newer.payloadHash,a.payloadHash);
assert.throws(()=>v3.approve(repinned,laterSnapshot,laterSha,validate(d).approvalStatement,at),/Exact approval required/);
// The UX may collect explicit bound natural-language approval, but the CLI wire stays exact.
assert.throws(()=>v3.approve(d,snapshot,sha,"t approve, m làm hết đi",at),/Exact approval required/);
assert.equal(v3.approve(d,snapshot,sha,validate(d).approvalStatement,at).approval.statement,validate(d).approvalStatement);
console.log("PASS: unified V3 existing/new projects, immutable legacy lineage, exact approval, DAG, new-publication guard and Atlas discovery");

// Advisory completion model (not a source of authorization).
const {next:nextAction,disposition}=require("../scripts/assistant-checkpoint.cjs");
const prep={discover:true,baseline:true,plan:true,validateHash:true,artifact:true};
const bound={...prep,approval:true,freshness:"NON_MATERIAL",reconcile:true,pr:true,prHead:"a".repeat(40)};
const passed={...bound,ci:"SUCCESS",ciHead:bound.prHead,requiredChecks:true};
for(const step of ["discover","baseline","plan","validateHash","artifact"])
  assert.equal(nextAction({...prep,[step]:false}),"DO_"+step.toUpperCase());
assert.equal(nextAction(prep),"AWAIT_BOUND_APPROVAL");
assert.equal(nextAction({...prep,approval:true,freshness:"UNKNOWN"}),"VERIFY_FRESHNESS");
assert.equal(nextAction({...bound,freshness:"MATERIAL"}),"REPREPARE");
assert.equal(nextAction({...bound,reconcile:false}),"DO_RECONCILE");
assert.equal(nextAction({...bound,conflictingIdentity:true}),"BLOCK_CONFLICT");
assert.equal(nextAction({...bound,pr:false}),"DO_PR");
assert.equal(nextAction({...bound,ci:"PENDING"}),"POLL_CI");
assert.equal(nextAction({...bound,ci:"FAILED"}),"DIAGNOSE_CI");
assert.equal(nextAction({...bound,ci:"SUCCESS",ciHead:"b".repeat(40),requiredChecks:true}),"VERIFY_CI");
assert.equal(nextAction({...passed,requiredChecks:false}),"VERIFY_CI");
assert.equal(nextAction(passed),"DO_MERGE");
assert.equal(nextAction({...passed,merge:true}),"DO_READBACK");
assert.equal(nextAction({...passed,merge:true,readBack:true}),"PUBLISHED");
assert.equal(nextAction({...passed,merge:true,readBack:true,approval:false}),"AWAIT_BOUND_APPROVAL");
assert.equal(disposition({...prep,validateHash:false},{action:"DO_VALIDATEHASH",attempted:false}),"DO_VALIDATEHASH");
assert.equal(disposition({...prep,validateHash:false},{action:"DO_VALIDATEHASH",attempted:true,alternativesExhausted:true,error:"no compute",remedy:"restore compute",checkpoint:"draft"}),"BLOCKED");
console.log("PASS: autonomous checkpoint preparation, approval, freshness, recovery, CI and read-back gates");
