"use strict";
const {execFileSync}=require("node:child_process"),{decodeUtf8}=require("./requirement-v2.cjs");
const FILE="requirement-publication/request.json",PREFIX="feature/requirement-publish/";
const sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
const utc=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x.replace("Z",".000Z");
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const git=(...args)=>execFileSync("git",args,{maxBuffer:64*1024*1024,stdio:["ignore","pipe","pipe"]});
const commit=ref=>git("rev-parse","--verify",ref+"^{commit}").toString().trim();
const read=(ref,file)=>git("show",ref+":"+file);
const list=(ref,root)=>git("ls-tree","-r","--name-only","-z",ref,"--",root).toString().split("\0").filter(Boolean);
function check(q){
  const fields=["schemaVersion","mode","intakeCommit","intakeRunId","reviewedMainCommit","reviewedSource","payloadHash","approvalStatement","approvedAt","semanticReview"];
  if(q?.schemaVersion==="1.1")fields.push("approvalTimeBasis","approvalEvidenceRunId");
  if(!q||typeof q!=="object"||Array.isArray(q)||Object.keys(q).sort().join()!==fields.sort().join()||!["1.0","1.1"].includes(q.schemaVersion)||!["publish","dry-run"].includes(q.mode)||!sha(q.intakeCommit)||!sha(q.reviewedMainCommit)||!hex(q.payloadHash)||!Number.isSafeInteger(q.intakeRunId)||q.intakeRunId<1)throw Error("Invalid publication request");
  if(q.reviewedSource!==null){const s=q.reviewedSource;if(!s||Object.keys(s).sort().join()!=="branch,commit,repository"||typeof s.repository!=="string"||!/^[-A-Za-z0-9_.]+\/[-A-Za-z0-9_.]+$/.test(s.repository)||typeof s.branch!=="string"||!s.branch||s.branch.length>200||!sha(s.commit))throw Error("Invalid source review")}
  const modern=q.schemaVersion==="1.1";
  if(q.mode==="dry-run"){
    if(q.approvalStatement!==null||q.approvedAt!==null||q.semanticReview!=="test-only"||(modern&&(q.approvalTimeBasis!==null||q.approvalEvidenceRunId!==null)))throw Error("Dry run must not carry approval");
  }else{
    if(q.semanticReview!=="verified"||typeof q.approvalStatement!=="string"||!/^APPROVE REQ-[a-f0-9-]{36} v[1-9][0-9]{0,3} sha256:[a-f0-9]{64}$/.test(q.approvalStatement)||!q.approvalStatement.endsWith(q.payloadHash))throw Error("Exact approval attestation required");
    if(!modern||q.approvalTimeBasis==="observed-human"){
      if(!utc(q.approvedAt)||(modern&&q.approvalEvidenceRunId!==null))throw Error("Observed approval UTC timestamp required");
    }else if(q.approvalTimeBasis==="verified-at-request"){
      if(q.approvedAt!==null||(q.approvalEvidenceRunId!==null&&(!Number.isSafeInteger(q.approvalEvidenceRunId)||q.approvalEvidenceRunId<1)))throw Error("Recovery approval requires null original timestamp and optional prior request run ID");
    }else throw Error("Invalid approval time basis");
  }
  return q;
}
function readRequest(head,main){
  if(!sha(head)||!sha(main))throw Error("Invalid request commit");
  const parents=git("rev-list","--parents","-n","1",head).toString().trim().split(" ");
  if(parents.length!==2)throw Error("Request must be one non-merge commit");
  const base=parents[1];git("merge-base","--is-ancestor",base,main);
  const diff=git("diff","--name-status","--no-renames","-z",base,head).toString().split("\0").filter(Boolean);
  if(diff.join("\0")!=="A\0"+FILE)throw Error("Request must add exactly one publication request");
  const raw=read(head,FILE);if(raw.length>16384)throw Error("Request too large");
  const q=check(JSON.parse(decodeUtf8(raw)));if(q.reviewedMainCommit!==base)throw Error("Review must pin request parent");
  return q;
}
function gate(event,branch,created){
  const head=commit("HEAD"),files=list(head,"requirement-publication/");
  if(event==="push"&&branch.startsWith(PREFIX)){
    const main=commit("refs/remotes/origin/main");
    if(files.length===0&&created){git("merge-base","--is-ancestor",head,main);console.log("PUBLICATION_AWAITING_REQUEST");return}
    readRequest(head,main);console.log("PUBLICATION_REQUEST_FORMAT_VALID; NO APPROVAL OR PUBLICATION VERIFIED");return;
  }
  if(files.length)throw Error("Publication request must never be merged to main");
}
module.exports={check,readRequest,gate,git,commit,read,list,FILE,PREFIX,sha,utc};
if(require.main===module){try{gate(process.env.GITHUB_EVENT_NAME||"",process.env.GITHUB_REF_NAME||"",process.env.INTAKE_BRANCH_CREATED==="true")}catch(e){console.error(String(e.message).replace(/[\r\n]/g," "));process.exitCode=1}}
