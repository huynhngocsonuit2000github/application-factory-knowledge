"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {validate,approve,parseApproved,parseApprovedBytes,canonical,payload,expectedPath,hash,schemas}=require("../scripts/requirement-v2.cjs");
const read=p=>JSON.parse(fs.readFileSync(path.join(__dirname,"..",p),"utf8"));
const draft=read("templates/requirement.v2.draft.json"),snapshot=read("tests/fixtures/knowledge-rev4.json"),pin=draft.knowledgeCommit;
const clone=x=>JSON.parse(JSON.stringify(x));
const check=x=>validate(x,snapshot,pin,hash,schemas);
const d=check(draft);assert.deepEqual(d.topologicalOrder,["TASK-001","TASK-002"]);assert.equal(d.authorization,"not-verified");
assert.equal(hash("abc"),"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
assert.equal(canonical({z:"Tiếng Việt",a:[2,1],b:"\n"}),'{"a":[2,1],"b":"\\n","z":"Tiếng Việt"}');
assert.equal(hash(canonical({b:1,a:2})),hash(canonical({a:2,b:1})));
const approved=approve(draft,snapshot,pin,hash,schemas,d.approvalStatement,"2026-12-01T12:00:00Z");
assert.equal(check(approved).payloadHash,d.payloadHash);
const bytes=canonical(approved)+"\n";assert.deepEqual(parseApproved(bytes),approved);
assert.equal(d.payloadHash,"b3f6d4ebf04c8a4f2141b7e62a538ceec89525880f70d0097a11546f187ec719");
assert.equal(fs.readFileSync(path.join(__dirname,"../templates/requirement.approved.example.json"),"utf8"),bytes);
assert.deepEqual(parseApprovedBytes(Buffer.from(bytes,"utf8")),approved);
assert.equal(expectedPath(approved),"requirements/approved/entertainment/REQ-12345678-1234-4234-8234-123456789abc/v0001.json");
const v2={...draft,version:2,supersedes:1};assert.notEqual(check(v2).payloadHash,d.payloadHash);
const single=clone(draft);single.tasks=single.tasks.slice(0,1);single.impactedModules=["library","new-playlist-module"];assert.equal(check(single).topologicalOrder.length,1);
const independent=clone(draft);independent.tasks[1].dependsOn=[];assert.equal(check(independent).topologicalOrder.length,2);
let count=0;const reject=(fn)=>{assert.throws(fn);count++};
for(const mutate of [
v=>v.title+=" altered",v=>v.tasks[0].tests.push("changed"),v=>v.payloadHash="0".repeat(64),v=>v.approval.approvedPayloadHash="0".repeat(64),
v=>v.approval.statement="OK",v=>v.approval.approvedAt="2026-02-30T12:00:00Z",v=>v.approval.extra=true,v=>v.status="draft",
v=>v.sourceCommit="0".repeat(40),v=>v.knowledgeCommit="0".repeat(40),v=>v.knowledgeRevision=999,v=>v.projectId="unknown",v=>v.sourceRepository="other/repo",
v=>v.tasks[0].dependsOn=["TASK-002"],v=>v.tasks[0].dependsOn=["TASK-001"],v=>v.tasks[0].dependsOn=["TASK-999"],v=>v.tasks[1].id=v.tasks[0].id,
v=>v.tasks[0].moduleIds=["missing"],v=>v.newModules=["library"],v=>v.newModules.push("unused"),v=>v.tasks[0].acceptanceCriteria=[],v=>v.tasks[0].kind="frontend",v=>v.tasks[0].deliverable=" ",
v=>v.version=2,v=>v.supersedes=1,v=>v.extra=true,v=>v.title="\ud800",v=>v.tasks=[]
]){const v=clone(approved);mutate(v);reject(()=>check(v))}
reject(()=>approve(draft,snapshot,pin,hash,schemas,"OK","2026-12-01T12:00:00Z"));
reject(()=>parseApproved(JSON.stringify(approved,null,2)+"\n"));reject(()=>parseApproved(bytes.replace(/\n$/,"\r\n")));reject(()=>parseApproved('{"status":"draft",'+bytes.slice(1)));reject(()=>parseApproved("\ufeff"+bytes));
reject(()=>parseApprovedBytes(Buffer.concat([Buffer.from(bytes.slice(0,-2)),Buffer.from([0xff]),Buffer.from("}\n")])));
reject(()=>validate(draft,snapshot,"0".repeat(40),hash,schemas));
const tamper=clone(draft);tamper.tasks[0].dependsOn=["TASK-002"];reject(()=>check(tamper));
const bad=clone(draft);bad.tasks[1].id=bad.tasks[0].id;reject(()=>check(bad));
console.log("PASS: V2 draft, approval hash, canonical bytes, single/parallel feature, supersession and "+count+" rejection cases. No authorization or Jira integration claimed.");

// Synthetic same-scope planning comparison; never publish these drafts.
const feature=clone(draft); feature.tasks=feature.tasks.slice(0,1); feature.impactedModules=["library","new-playlist-module"]; const original=feature.tasks[0];
const scrum=clone(feature); const make=(id,title,kind,dependsOn,deliverable,criteria,test)=>({...clone(original),id,title,kind,dependsOn,description:deliverable,deliverable,scope:[deliverable],acceptanceCriteria:[criteria],tests:[test]});
scrum.tasks=[make("TASK-001","Playlist contract","foundation",[],"Define playlist data interface","Interface compiles","Contract test"),make("TASK-002","Playlist persistence","feature",["TASK-001"],"Implement playlist repository","CRUD round trip works","Persistence test"),make("TASK-003","Playlist UI","feature",["TASK-001"],"Implement playlist UI against interface","Create edit delete controls work with fake repository","UI component test"),make("TASK-004","Playlist integration","feature",["TASK-002","TASK-003"],"Connect UI and repository","Create edit delete persist across reload","Integration regression test")];
assert.equal(check(feature).topologicalOrder.length,1); assert.deepEqual(check(scrum).topologicalOrder,["TASK-001","TASK-002","TASK-003","TASK-004"]); assert.notEqual(check(feature).payloadHash,check(scrum).payloadHash); assert.deepEqual(scrum.tasks[1].dependsOn,scrum.tasks[2].dependsOn); const invalidMode=clone(scrum); invalidMode.planningMode="scrum"; assert.throws(()=>check(invalidMode)); const cycle=clone(scrum); cycle.tasks[0].dependsOn=["TASK-004"]; assert.throws(()=>check(cycle)); const syntheticApproved=approve(scrum,snapshot,pin,hash,schemas,check(scrum).approvalStatement,"2026-12-01T12:00:00Z"); assert.equal(check(syntheticApproved).payloadHash,check(scrum).payloadHash); console.log("PASS: synthetic Feature/Scrum decomposition, fork/join DAG and unchanged V2 approval contract.");
