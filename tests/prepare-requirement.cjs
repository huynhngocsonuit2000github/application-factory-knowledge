"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process"),{prepare,gate,INTAKE,PREFIX}=require("../scripts/prepare-requirement.cjs");
const {canonical}=require("../scripts/requirement-v2.cjs"),v3=require("../scripts/requirement-v3.cjs");
const original=require("../templates/requirement.v2.draft.json"),snapshot=require("./fixtures/knowledge-rev4.json");
const {sourceRepository,sourceCommit,...rest}=original;
const old=process.cwd(),tmp=fs.mkdtempSync(path.join(os.tmpdir(),"intake-test-"));
function git(...a){return execFileSync("git",a,{stdio:["ignore","pipe","pipe"]}).toString().trim()}
function write(p,s){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s)}
function commit(message){git("add",".");git("commit","-m",message);return git("rev-parse","HEAD")}
try{
process.chdir(tmp);git("init","-b","main");git("config","user.name","Fixture");git("config","user.email","fixture@example.invalid");
write("docs/knowledge.json",JSON.stringify(snapshot));let main=commit("fixture knowledge");
const draft={...rest,schemaVersion:"3.0",projectName:"Entertainment",id:"REQ-6ba343ee-6777-4555-8999-123456789abc",knowledgeCommit:main};
function submit(d,extra=false){git("checkout","--detach",main);write(INTAKE,JSON.stringify(d));if(extra)write("unexpected.txt","bad");return commit("draft")}
git("update-ref","refs/remotes/origin/main",main);
assert.equal(gate("push",PREFIX+"fixture","unused",true),null);
assert.throws(()=>gate("push",PREFIX+"fixture","unused",false),/exactly one/);
let head=submit(draft),out=path.join(tmp,"..",path.basename(tmp)+"-artifact");
const run=(output=out)=>prepare({head,main,output});
let receipt=run();assert.equal(receipt.state,"VALIDATED_UNAPPROVED");assert.equal(receipt.authorization,"none");
assert.equal(receipt.payloadHash,v3.validate(draft,snapshot,main).payloadHash);
assert.equal(fs.readFileSync(path.join(out,"frozen-draft.json"),"utf8"),canonical(draft)+"\n");
assert.deepEqual(run(),receipt);fs.writeFileSync(path.join(out,"receipt.json"),"tampered");assert.throws(()=>run(),/conflict/);fs.rmSync(out,{recursive:true});
git("update-ref","refs/remotes/origin/main",main);
assert.equal(gate("push",PREFIX+"fixture",out).payloadHash,receipt.payloadHash);assert.throws(()=>gate("pull_request",PREFIX+"fixture",out),/never be merged/);
fs.rmSync(out,{recursive:true});
head=submit({...draft,status:"approved"});assert.throws(()=>run(),/Only unapproved/);
head=submit({...draft,version:2,supersedes:1});assert.throws(()=>run(),/predecessor/);
head=submit({...draft,knowledgeCommit:"a".repeat(40)});assert.throws(()=>run(),/pin/);
head=submit({...draft,tasks:draft.tasks.map(t=>({...t,dependsOn:[t.id]}))});assert.throws(()=>run(),/dependency/);
head=submit(draft,true);assert.throws(()=>run(),/exactly one/);
head=submit(draft);assert.throws(()=>prepare({head,main:"f".repeat(40),output:out}),/not an ancestor/);
const previousMain=main;git("checkout","--detach",main);write("unrelated.txt","advance");main=commit("unrelated change");
receipt=run();assert.equal(receipt.knowledgeCommit,previousMain);assert.equal(receipt.observedMainCommit,main);fs.rmSync(out,{recursive:true});
// Existing lineage across approved history, exact duplicate prevention, overlap candidates.
git("checkout","--detach",main);const pinnedDraft={...draft,knowledgeCommit:main};const approved=v3.approve(pinnedDraft,snapshot,main,v3.validate(pinnedDraft,snapshot,main).approvalStatement,"2026-12-19T00:00:00Z");
write(v3.expectedPath(approved),canonical(approved)+"\n");main=commit("synthetic approved fixture");
head=submit({...draft,knowledgeCommit:main});assert.throws(()=>run(),/Version already exists/);
head=submit({...draft,knowledgeCommit:main,version:2,supersedes:1});receipt=run();assert.equal(receipt.projectCandidates.length,1);assert.equal(receipt.projectCandidates[0].sameTitle,true);assert.equal(receipt.semanticOverlapReview,"required");
fs.rmSync(out,{recursive:true});
head=submit({...draft,knowledgeCommit:main,projectId:"new-app",projectName:"New App",id:"REQ-77777777-7777-4777-8777-777777777777",newModules:[...draft.impactedModules]});
assert.equal(run().state,"VALIDATED_UNAPPROVED");fs.rmSync(out,{recursive:true});
console.log("PASS: preparation, replay, conflict, lineage, draft-only, stale base, DAG, existing/new projects and merge guard");
}finally{process.chdir(old);fs.rmSync(tmp,{recursive:true,force:true});fs.rmSync(path.join(tmp,"..",path.basename(tmp)+"-artifact"),{recursive:true,force:true})}
