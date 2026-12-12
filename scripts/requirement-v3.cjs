"use strict";
const fs=require("node:fs");
const {shape,validatePlan,canonical,payload,hash,decodeUtf8,parseApprovedBytes}=require("./requirement-v2.cjs");
const schemas={draft:require("../schemas/requirement.v3.draft.schema.json"),approved:require("../schemas/requirement.v3.approved.schema.json")};
const expectedPath=v=>"requirements/approved/"+v.projectId+"/"+v.id+"/v"+String(v.version).padStart(4,"0")+".json";
const statement=(v,h)=>"APPROVE "+v.id+" v"+v.version+" sha256:"+h;
function validate(v,snapshot,knowledgeSha){
  const approved=v?.status==="approved";
  shape(approved?schemas.approved:schemas.draft,v);canonical(v);
  if(v.version===1?v.supersedes!==null:v.supersedes!==v.version-1)throw Error("Invalid supersession");
  if(v.knowledgeCommit!==knowledgeSha||snapshot.revision!==v.knowledgeRevision)throw Error("Knowledge snapshot mismatch");
  if(!Array.isArray(snapshot.projects))throw Error("Invalid knowledge snapshot");
  const p=snapshot.projects.find(p=>p.projectId===v.projectId);
  const order=validatePlan(v,new Set(p?p.moduleRecords.map(m=>m.id):[]));
  const h=hash(canonical(payload(v)));
  if(approved){
    if(v.payloadHash!==h||v.approval.approvedPayloadHash!==h||v.approval.statement!==statement(v,h))throw Error("Approval payload mismatch");
    const at=new Date(v.approval.approvedAt);
    if(!Number.isFinite(at.valueOf())||at.toISOString()!==v.approval.approvedAt.replace("Z",".000Z"))throw Error("Invalid approval timestamp");
  }
  return {payloadHash:h,approvalStatement:statement(v,h),path:expectedPath(v),topologicalOrder:order,authorization:"not-verified",sourceBinding:"local-dry-run"};
}
function approve(d,snapshot,sha,exact,at){
  if(d.status!=="draft")throw Error("Only drafts can be approved");
  const r=validate(d,snapshot,sha);
  if(exact!==r.approvalStatement)throw Error("Exact approval required");
  const v={...d,status:"approved",payloadHash:r.payloadHash,approval:{method:"chatgpt-explicit",approvedAt:at,statement:exact,approvedPayloadHash:r.payloadHash}};
  validate(v,snapshot,sha);return v;
}
module.exports={validate,approve,expectedPath,schemas};
if(require.main===module){try{
  const [cmd,file,snapshotFile,sha,exact,at]=process.argv.slice(2);
  if(!["hash","validate","approve"].includes(cmd)||!file||!snapshotFile||!sha)throw Error("Usage: node scripts/requirement-v3.cjs <hash|validate|approve> <intake.json> <pinned-knowledge.json> <knowledge-commit> [exact-approval] [UTC-time]");
  const bytes=fs.readFileSync(file),d=JSON.parse(decodeUtf8(bytes)),v=d.status==="approved"?parseApprovedBytes(bytes):d;
  const snapshot=JSON.parse(fs.readFileSync(snapshotFile,"utf8"));
  if(cmd==="approve")process.stdout.write(canonical(approve(v,snapshot,sha,exact,at))+"\n");
  else console.log(JSON.stringify(validate(v,snapshot,sha),null,2));
}catch(e){console.error(e.message);process.exitCode=1}}
