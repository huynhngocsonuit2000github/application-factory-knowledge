"use strict";
// Read-only deterministic draft preparation; never creates approved files or authorizes execution.
const fs=require("node:fs"),path=require("node:path"),{execFileSync}=require("node:child_process");
const {canonical,decodeUtf8,parseApprovedBytes}=require("./requirement-v2.cjs");
const v3=require("./requirement-v3.cjs"),inbox=require("./validate-approved-inbox.cjs"),visual=require("./visual-qa.cjs"),design=require("./design-artifacts.cjs");
const INTAKE="requirement-intake/draft.json",PREFIX="feature/requirement-intake/";
const ROOTS=["requirements/approved/","requirements/greenfield/"];
const LIMIT=2*1024*1024;
const sha=s=>/^[a-f0-9]{40}$/.test(s);
function git(...args){return execFileSync("git",args,{maxBuffer:64*1024*1024,stdio:["ignore","pipe","pipe"]})}
function commit(ref){const s=git("rev-parse","--verify",ref+"^{commit}").toString().trim();if(!sha(s))throw Error("Invalid commit");return s}
function list(ref,roots){return git("ls-tree","-r","--name-only","-z",ref,"--",...roots).toString().split("\0").filter(Boolean)}
function read(ref,p){return git("show",ref+":"+p)}
function snapshot(ref){return JSON.parse(decodeUtf8(read(ref,"docs/knowledge.json")))}
function normalize(s){return s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ")}
function prepare({head,main,output}){
  if(!sha(head)||!sha(main))throw Error("Full verified commit SHAs required");
  const parents=git("rev-list","--parents","-n","1",head).toString().trim().split(" ");
  if(parents.length!==2)throw Error("Intake must be one non-merge commit");
  const base=parents[1];
  try{git("merge-base","--is-ancestor",base,main)}catch{throw Error("Intake base is not an ancestor of observed main")}
  const diff=git("diff","--name-status","--no-renames","-z",base,head).toString().split("\0").filter(Boolean);
  if(diff.length!==2||diff[0]!=="A"||diff[1]!==INTAKE)throw Error("Intake must add exactly one draft file; never merge this branch");
  const blob=read(head,INTAKE);if(blob.length>LIMIT)throw Error("Draft exceeds 2 MiB");
  const draft=JSON.parse(decodeUtf8(blob));
  if(draft.status!=="draft"||draft.approval!==null||draft.payloadHash!==null)throw Error("Only unapproved draft accepted");
  if(draft.id==="REQ-12345678-1234-4234-8234-123456789abc")throw Error("Reserved example ID");
  if(draft.knowledgeCommit!==base)throw Error("Draft must pin intake base");
  const result=v3.validate(draft,snapshot(base),base),frozen=canonical(draft)+"\n";
  const visualTargets=visual.validatePlan(draft,p=>read(base,p));
  const designArtifacts=design.validateDesignPlan(draft,p=>design.pinnedRead(base,p),design.pinnedHasContract(base));
  if(Buffer.byteLength(frozen)>LIMIT)throw Error("Canonical draft exceeds 2 MiB");
  const entries=list(main,ROOTS).filter(p=>!ROOTS.some(r=>p===r+"README.md")).map(p=>[p,read(main,p)]);
  // Official committed inbox validation, including historic snapshots and version lineage.
  inbox.validateEntries(entries,ref=>{
    if(!sha(ref))throw Error("Invalid historic pin");
    git("merge-base","--is-ancestor",ref,main);return snapshot(ref);
  });
  const records=entries.map(([path,bytes])=>({path,value:parseApprovedBytes(bytes)}));
  const lineage=records.filter(r=>r.value.id===draft.id);
  if(lineage.some(r=>r.value.projectId!==draft.projectId))throw Error("Requirement ID belongs to a different project");
  const latest=lineage.reduce((n,r)=>Math.max(n,r.value.version),0);
  if(draft.version!==latest+1)throw Error("Version already exists or predecessor missing");
  // Candidate inventory, not semantic clearance. Never equate shared modules with duplicate work.
  const candidates=records.filter(r=>r.value.projectId===draft.projectId).map(({path,value:v})=>({
    path,id:v.id,version:v.version,title:v.title,
    sameTitle:normalize(v.title)===normalize(draft.title),
    sharedModules:v.impactedModules.filter(m=>draft.impactedModules.includes(m)),
    sameTaskTitles:v.tasks.filter(t=>draft.tasks.some(d=>normalize(t.title)===normalize(d.title))).map(t=>t.title)
  }));
  const receipt={state:"VALIDATED_UNAPPROVED",authorization:"none",sourceReview:"required",semanticOverlapReview:"required",
    intakeCommit:head,observedMainCommit:main,knowledgeCommit:base,knowledgeRevision:draft.knowledgeRevision,projectId:draft.projectId,id:draft.id,version:draft.version,
    payloadHash:result.payloadHash,approvalStatement:result.approvalStatement,expectedApprovedPath:result.path,topologicalOrder:result.topologicalOrder,
    approvedInventoryCount:records.length,projectCandidates:candidates,...(visualTargets.length?{visualTargets}:{}),...(designArtifacts.length?{designArtifacts}:{})};
  // Atomic directory rename avoids partial artifacts. Replays must produce identical bytes.
  const files={"frozen-draft.json":frozen,"receipt.json":JSON.stringify(receipt,null,2)+"\n"};
  if(fs.existsSync(output)){
    if(!fs.statSync(output).isDirectory()||Object.keys(files).some(k=>!fs.existsSync(path.join(output,k))||fs.readFileSync(path.join(output,k),"utf8")!==files[k]))throw Error("Recovery artifact conflict");
  }else{
    fs.mkdirSync(path.dirname(output),{recursive:true});
    const tmp=fs.mkdtempSync(output+".tmp-");
    try{for(const [k,v] of Object.entries(files))fs.writeFileSync(path.join(tmp,k),v,{flag:"wx"});fs.renameSync(tmp,output)}
    finally{fs.rmSync(tmp,{recursive:true,force:true})}
  }
  return receipt;
}
function gate(event,branch,output,created=false){
  const head=commit("HEAD"),paths=list(head,["requirement-intake/"]);
  if(event==="push"&&branch.startsWith(PREFIX)){
    const main=commit("refs/remotes/origin/main");
    if(!paths.length&&created){git("merge-base","--is-ancestor",head,main);console.log("INTAKE_AWAITING_DRAFT: branch created; no payload validated");return null}
    if(paths.length!==1||paths[0]!==INTAKE)throw Error("Intake branch must contain exactly one unapproved draft");
    const receipt=prepare({head,main,output});
    // Print only bounded schema-validated values: draft contents are untrusted data.
    console.log("VALIDATED_UNAPPROVED "+receipt.approvalStatement);
    console.log("SOURCE_AND_SEMANTIC_OVERLAP_REVIEW_REQUIRED");
    return receipt;
  }
  if(paths.length)throw Error("Unapproved intake files may never be merged or published to main");
  console.log("PASS: no unapproved intake files");return null;
}
module.exports={prepare,gate,INTAKE,PREFIX};
if(require.main===module){try{const receipt=gate(process.env.GITHUB_EVENT_NAME||"",process.env.GITHUB_REF_NAME||"",process.argv[2]||"requirement-preparation",process.env.INTAKE_BRANCH_CREATED==="true");if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,"prepared="+Boolean(receipt)+"\n")}
catch(e){console.error("Preparation failed: "+String(e.message).replace(/[\r\n]/g," "));process.exitCode=1}}
