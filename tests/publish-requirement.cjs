"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const R=require("../scripts/publication-request.cjs"),P=require("../scripts/publish-requirement.cjs");
const {canonical}=require("../scripts/requirement-v2.cjs"),v3=require("../scripts/requirement-v3.cjs");
const original=require("../templates/requirement.v2.draft.json"),snapshot=require("./fixtures/knowledge-rev4.json");
const repo="huynhngocsonuit2000github/application-factory-knowledge",actor=120291698,repoId=1488766833,wf=449817582;
const head="b".repeat(40),merge="c".repeat(40);
const old=process.cwd(),tmp=fs.mkdtempSync(path.join(os.tmpdir(),"publish-test-")),out=path.join(tmp,"recovery");
const steps=["Run node tests/requirement-v3.cjs","Run node tests/approved-inbox.cjs","Run node scripts/validate-approved-inbox.cjs","Prepare public-safe draft / prohibit draft publication","Validate publication request / prohibit merge"].map(name=>({name,status:"completed",conclusion:"success"}));
const jobs={total_count:1,jobs:[{name:"validate",status:"completed",conclusion:"success",steps}]};
const git=(...a)=>R.git(...a).toString().trim();
function write(p,s){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s)}
async function main(){
process.chdir(tmp);git("init","-b","main");git("config","user.name","Test");git("config","user.email","test@example.invalid");write("docs/knowledge.json",JSON.stringify(snapshot));write("PROJECTS.json",JSON.stringify({projects:[]}));git("add",".");git("commit","-m","fixture");
const base=git("rev-parse","HEAD"),{sourceRepository,sourceCommit,...rest}=original;
const draft={...rest,schemaVersion:"3.0",projectName:"Test",id:"REQ-2e79fb36-7f3c-4c2a-9db7-0f769b886901",knowledgeCommit:base};
const v=v3.validate(draft,snapshot,base),q={schemaVersion:"1.0",mode:"publish",intakeCommit:"a".repeat(40),intakeRunId:1,reviewedMainCommit:base,reviewedSource:null,payloadHash:v.payloadHash,approvalStatement:v.approvalStatement,approvedAt:"2026-12-19T00:00:00Z",semanticReview:"verified"};
assert.deepEqual(R.check(q),q);assert.throws(()=>R.check({...q,approvalStatement:null}),/approval/);assert.throws(()=>R.check({...q,mode:"dry-run"}),/must not carry/);
write(R.FILE,JSON.stringify(q));git("add",".");git("commit","-m","request");assert.deepEqual(R.readRequest(git("rev-parse","HEAD"),base),q);assert.throws(()=>R.gate("pull_request","test",false),/never be merged/);
git("checkout","--detach",base);
const observed={...q,schemaVersion:"1.1",approvalTimeBasis:"observed-human",approvalEvidenceRunId:null};
const recovery={...observed,approvedAt:null,approvalTimeBasis:"verified-at-request"};
const intakeRun={created_at:"2026-12-18T23:59:00Z"},requestRun={id:50,created_at:"2026-12-19T00:01:00Z"};
for(const variant of [observed,recovery])assert.deepEqual(R.check(variant),variant);
assert.deepEqual(P.approvalTime(recovery,intakeRun,requestRun),{approvalTimeBasis:"verified-at-request",originalApprovedAt:null,approvalVerifiedAt:requestRun.created_at,wireApprovedAt:requestRun.created_at,approvalEvidenceRunId:50});
assert.equal(P.approvalTime(observed,intakeRun,requestRun).wireApprovedAt,q.approvedAt);
assert.equal(P.approvalTime(q,intakeRun,requestRun).wireApprovedAt,q.approvedAt);
assert.throws(()=>P.approvalTime(recovery,intakeRun,{...requestRun,created_at:"2026-12-18T23:58:00Z"}),/window/);
assert.throws(()=>P.approvalTime(recovery,intakeRun,{...requestRun,created_at:"2026-02-30T00:00:00Z"}),/invalid/);
for(const variant of [{...recovery,approvalStatement:null},{...recovery,approvalStatement:q.approvalStatement.replace(q.payloadHash,"f".repeat(64))},{...recovery,approvedAt:q.approvedAt},{...recovery,approvalTimeBasis:null},{...recovery,approvalEvidenceRunId:0},{...observed,approvedAt:null},{...observed,approvedAt:"2026-02-30T00:00:00Z"},{...q,approvedAt:null}])assert.throws(()=>R.check(variant));
const dry={...recovery,mode:"dry-run",approvalStatement:null,semanticReview:"test-only",approvalTimeBasis:null};
assert.deepEqual(R.check(dry),dry);assert.throws(()=>R.check({...dry,approvalTimeBasis:"verified-at-request"}),/must not carry/);
const recovered=v3.approve(draft,snapshot,base,recovery.approvalStatement,P.approvalTime(recovery,intakeRun,requestRun).wireApprovedAt);
assert.equal(recovered.approval.approvedAt,requestRun.created_at);assert.equal(v3.validate(recovered,snapshot,base).payloadHash,q.payloadHash);
write(R.FILE,JSON.stringify(recovery));git("add",".");git("commit","-m","prior authenticated request");const priorHead=git("rev-parse","HEAD");
git("remote","add","origin",tmp);git("checkout","--detach",base);
const priorRun={id:50,created_at:requestRun.created_at,workflow_id:wf,event:"push",head_sha:priorHead,head_branch:"feature/requirement-publish/prior",status:"completed",conclusion:"success",repository:{id:repoId},head_repository:{id:repoId},actor:{id:actor}};
const lookup=async(method,url)=>url.endsWith("/jobs?per_page=100")?jobs:priorRun;
const resumed={...recovery,approvalEvidenceRunId:50},later={id:51,created_at:"2026-12-19T00:03:00Z"};
assert.deepEqual(await P.resolveApprovalTime(lookup,resumed,intakeRun,later,base),P.approvalTime(recovery,intakeRun,requestRun));
await assert.rejects(P.resolveApprovalTime(lookup,{...resumed,intakeRunId:2},intakeRun,later,base),/same frozen approval/);
await assert.rejects(P.resolveApprovalTime(async(m,u)=>u.endsWith("/jobs?per_page=100")?jobs:{...priorRun,actor:{id:999}},resumed,intakeRun,later,base),/Untrusted/);

const approved=recovered,bytes=Buffer.from(canonical(approved)+"\n"),expected=v3.expectedPath(draft),sha=P.blobSha(bytes);
const blob={type:"file",encoding:"base64",content:bytes.toString("base64"),sha},pr={number:22,state:"open",draft:false,merged:false,merged_at:null,user:{id:actor},head:{sha:head,repo:{id:repoId}},base:{ref:"main",sha:base,repo:{id:repoId}},changed_files:1};
const run={id:17,workflow_id:wf,event:"pull_request",head_sha:head,status:"completed",conclusion:"success",repository:{id:repoId},head_repository:{id:repoId},actor:{id:actor},pull_requests:[{number:22,base:{sha:base}}]};
P.runValid(run,head,"pull_request");assert.throws(()=>P.runValid({...run,actor:{id:999}},head,"pull_request"),/Untrusted/);assert.throws(()=>P.requiredJobs({total_count:1,jobs:[{...jobs.jobs[0],steps:steps.slice(1)}]},"publication"),/missing/);
let mainSha=base,branch=null,prExists=false,created=0,createdPR=0,merges=0,mode="success",mergeMessage;
const api=async(method,url,body)=>{
 if(url==="/user")return {id:actor};
 if(url.includes("/git/ref/heads/main"))return {object:{sha:mainSha}};
 if(url.includes("/pulls?"))return prExists?[pr]:[];
 if(url.includes("/contents/")){
  if(method==="PUT"){created++;branch=head;return {commit:{sha:head}}}
  if(url.endsWith("ref="+base))return null;
  if(url.endsWith("ref="+merge)||url.endsWith("ref="+head)||url.includes("feature%2Frequirement-approved"))return branch===head?blob:null;
  return null
 }
 if(url.includes("/git/ref/heads/feature"))return branch?{object:{sha:branch}}:null;
 if(url.endsWith("/git/refs")&&method==="POST"){branch=base;return {}}
 if(url.endsWith("/pulls")&&method==="POST"){createdPR++;prExists=true;return pr}
 if(url.includes("/pulls/22/files"))return [{filename:expected,status:"added",sha}];
 if(url.includes("/actions/workflows/"))return {workflow_runs:[mode==="badci"?{...run,conclusion:"failure"}:run]};
 if(url.includes("/actions/runs/17/jobs"))return jobs;
 if(url.endsWith("/pulls/22/merge")){merges++;mergeMessage=body.commit_message;pr.merged=true;pr.merged_at="now";pr.merged_by={id:actor};pr.merge_commit_sha=merge;pr.state="closed";mainSha=merge;return {merged:true,sha:merge}}
 if(url.endsWith("/pulls/22"))return pr;
 if(url.endsWith("/git/commits/"+merge))return {parents:[{sha:base}],message:mergeMessage};
 if(url.includes("/compare/"))return {status:"identical"};
 throw Error("Unexpected "+method+" "+url)
};
const plan={q:recovery,draft,bytes,expected,output:out,approvalEvidence:P.approvalTime(recovery,intakeRun,requestRun)};
mode="badci";await assert.rejects(P.publish(api,plan,{poll:1}),/Untrusted/);assert.equal(merges,0);assert.equal(created,1);assert.equal(createdPR,1);
mode="success";const receipt=await P.publish(api,plan,{poll:1});assert.equal(receipt.state,"PUBLISHED");assert.equal(merges,1);assert.equal(created,1);assert.equal(createdPR,1);
assert.equal((await P.publish(api,plan,{poll:1})).mergeCommit,merge);assert.equal(merges,1);assert.equal(mergeMessage,P.timeProvenance(plan.approvalEvidence));
mergeMessage="missing";await assert.rejects(P.publish(api,plan,{poll:1}),/provenance missing/);assert.equal(merges,1);
assert.throws(()=>R.check({...q,payloadHash:"a".repeat(64)}),/approval/);
console.log("PASS: request isolation, exact approval, observed/recovery time, stable prior request, actor/CI rejection, remote reconciliation, PR/merge/read-back and replay (mock REST)");
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{process.chdir(old);fs.rmSync(tmp,{recursive:true,force:true})});
