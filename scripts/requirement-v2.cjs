"use strict";
const fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto");
const root=path.join(__dirname,"..");
const schemas={draft:require("../schemas/requirement.v2.draft.schema.json"),approved:require("../schemas/approved-requirement.schema.json")};
const hash=s=>createHash("sha256").update(s,"utf8").digest("hex");
function shape(s,v,p="$"){
  function fail(msg){throw Error(p+": "+msg)}
  if(Object.hasOwn(s,"const")&&v!==s.const)fail("invalid constant");
  if(s.enum&&!s.enum.includes(v))fail("invalid enum");
  if(s.anyOf){for(const a of s.anyOf){try{shape(a,v,p);return}catch{}}fail("no matching type")}
  if(s.type==="object"){
    if(!v||typeof v!=="object"||Array.isArray(v))fail("object required");
    for(const k of s.required)if(!Object.hasOwn(v,k))fail("missing "+k);
    for(const k of Object.keys(v)){if(!Object.hasOwn(s.properties,k))fail("unknown "+k);shape(s.properties[k],v[k],p+"."+k)}
  }else if(s.type==="array"){
    if(!Array.isArray(v)||v.length<(s.minItems??0)||v.length>(s.maxItems??Infinity))fail("invalid array");
    if(s.uniqueItems&&new Set(v).size!==v.length)fail("duplicate value");
    v.forEach((x,i)=>shape(s.items,x,p+"["+i+"]"))
  }else if(s.type==="string"){
    if(typeof v!=="string"||v.trim().length<(s.minLength??0)||(s.pattern&&!new RegExp(s.pattern).test(v)))fail("invalid string")
  }else if(s.type==="integer"){
    if(!Number.isSafeInteger(v)||v<(s.minimum??-Infinity)||v>(s.maximum??Infinity))fail("invalid integer")
  }else if(s.type==="null"&&v!==null)fail("must be null");
}

function canonical(v){
  if(v===null)return "null";
  if(typeof v==="string"){for(const ch of v){const c=ch.codePointAt(0);if(c>=0xd800&&c<=0xdfff)throw Error("Unpaired Unicode surrogate")}return JSON.stringify(v)}
  if(typeof v==="boolean")return JSON.stringify(v);
  if(typeof v==="number"){if(!Number.isSafeInteger(v))throw Error("Only safe integers allowed");return JSON.stringify(v)}
  if(Array.isArray(v))return "["+v.map(canonical).join(",")+"]";
  if(v&&typeof v==="object")return "{"+Object.keys(v).sort().map(k=>canonical(k)+":"+canonical(v[k])).join(",")+"}";
  throw Error("Unsupported JSON value");
}

function payload(v){const {status,payloadHash,approval,...p}=v;return p}

function statement(v,h){return "APPROVE "+v.id+" v"+v.version+" sha256:"+h}

function expectedPath(v){return "requirements/approved/"+v.projectId+"/"+v.id+"/v"+String(v.version).padStart(4,"0")+".json"}

function validatePlan(v,known){
  const newIds=new Set(v.newModules);
  if([...newIds].some(x=>known.has(x)||!v.impactedModules.includes(x)))throw Error("Invalid new module");
  if(v.impactedModules.some(x=>!known.has(x)&&!newIds.has(x)))throw Error("Unknown impacted module");
  const ids=new Set(v.tasks.map(t=>t.id));if(ids.size!==v.tasks.length)throw Error("Duplicate task ID");
  const used=new Set(v.tasks.flatMap(t=>t.moduleIds));
  if(v.impactedModules.some(x=>!used.has(x)))throw Error("Impacted module not assigned");
  const graph=new Map();
  for(const t of v.tasks){
    if(t.moduleIds.some(x=>!v.impactedModules.includes(x)))throw Error("Undeclared task module");
    if(t.dependsOn.some(x=>!ids.has(x)||x===t.id))throw Error("Unknown or self dependency");
    graph.set(t.id,new Set(t.dependsOn));
  }
  const order=[];
  while(graph.size){const ready=[...graph].filter(([,d])=>!d.size).map(([id])=>id).sort();if(!ready.length)throw Error("Dependency cycle");for(const id of ready){graph.delete(id);order.push(id)}for(const deps of graph.values())for(const id of ready)deps.delete(id)}
  return order;
}

function validate(v,snapshot,knowledgeSha,hash,schemas){
  const approved=v?.status==="approved";shape(approved?schemas.approved:schemas.draft,v);canonical(v);
  if(v.version===1?v.supersedes!==null:v.supersedes!==v.version-1)throw Error("Invalid supersession");
  if(v.knowledgeCommit!==knowledgeSha||snapshot.revision!==v.knowledgeRevision)throw Error("Knowledge snapshot mismatch");
  const p=snapshot.projects.find(x=>x.projectId===v.projectId);
  if(!p||p.source.repository!==v.sourceRepository||p.source.commit!==v.sourceCommit)throw Error("Unknown project or source snapshot mismatch");
  const order=validatePlan(v,new Set(p.moduleRecords.map(x=>x.id)));
  const h=hash(canonical(payload(v)));
  if(approved){
    if(v.payloadHash!==h||v.approval.approvedPayloadHash!==h||v.approval.statement!==statement(v,h))throw Error("Approval payload mismatch");
    const at=new Date(v.approval.approvedAt);if(!Number.isFinite(at.valueOf())||at.toISOString()!==v.approval.approvedAt.replace("Z",".000Z"))throw Error("Invalid approval timestamp");
  }
  return {payloadHash:h,approvalStatement:statement(v,h),path:expectedPath(v),topologicalOrder:order,authorization:"not-verified"};
}

function approve(d,snapshot,knowledgeSha,hash,schemas,exact,at){
  if(d.status!=="draft")throw Error("Only drafts can be approved");
  const r=validate(d,snapshot,knowledgeSha,hash,schemas);
  if(exact!==r.approvalStatement)throw Error("Exact approval statement required");
  const v={...d,status:"approved",payloadHash:r.payloadHash,approval:{method:"chatgpt-explicit",approvedAt:at,statement:exact,approvedPayloadHash:r.payloadHash}};
  validate(v,snapshot,knowledgeSha,hash,schemas);return v;
}

function parseApproved(raw){const v=JSON.parse(raw);if(v.status!=="approved"||raw!==canonical(v)+"\n")throw Error("Approved file must be canonical JSON plus LF");return v}
function decodeUtf8(bytes){return new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes)}
function parseApprovedBytes(bytes){return parseApproved(decodeUtf8(bytes))}
module.exports={shape,validatePlan,canonical,payload,statement,expectedPath,validate,approve,parseApproved,parseApprovedBytes,decodeUtf8,hash,schemas};
if(require.main===module){try{
  const [cmd,file,snapshotFile,knowledgeSha,exact,at]=process.argv.slice(2);
  if(!["hash","validate","approve"].includes(cmd)||!file||!snapshotFile||!knowledgeSha)throw Error("Usage: node scripts/requirement-v2.cjs <hash|validate|approve> <requirement.json> <pinned-knowledge.json> <pinned-knowledge-commit> [exact-approval-statement] [UTC-time]");
  const raw=decodeUtf8(fs.readFileSync(file)),parsed=JSON.parse(raw),v=parsed.status==="approved"?parseApproved(raw):parsed;
  const snapshot=JSON.parse(fs.readFileSync(snapshotFile,"utf8"));
  if(cmd==="approve"){process.stdout.write(canonical(approve(v,snapshot,knowledgeSha,hash,schemas,exact,at))+"\n")}
  else{console.log(JSON.stringify(validate(v,snapshot,knowledgeSha,hash,schemas),null,2))}
}catch(e){console.error(e.message);process.exitCode=1}}
