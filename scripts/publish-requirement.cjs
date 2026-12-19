"use strict";
// Trusted-main worker, never executes branch code. REST token must authenticate the configured owner.
const fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto");
const {canonical,decodeUtf8,parseApprovedBytes}=require("./requirement-v2.cjs"),v3=require("./requirement-v3.cjs");
const {prepare}=require("./prepare-requirement.cjs"),req=require("./publication-request.cjs");
const REPO="huynhngocsonuit2000github/application-factory-knowledge",REPO_ID=1488766833,ACTOR=120291698,WORKFLOW=449817582;
const encodePath=p=>p.split("/").map(encodeURIComponent).join("/");
const buf=b=>Buffer.from(b.content.replace(/\s/g,""),"base64");
const blobSha=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const must=(ok,msg)=>{if(!ok)throw Error(msg)};
function rest(token){
  return async(method,url,body)=>{
    if(!url.startsWith("/")||url.startsWith("//"))throw Error("Invalid API path");
    const response=await fetch("https://api.github.com"+url,{method,headers:{"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"factory-publication-engine"},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});
    if(response.status===404&&method==="GET")return null;
    if(!response.ok)throw Error(method+" GitHub API HTTP "+response.status+" at "+url.split("?")[0]);
    if(response.status===204)return null;
    return response.json();
  }
}
function runValid(r,head,event,branch){
  must(r&&r.workflow_id===WORKFLOW&&r.event===event&&r.head_sha===head&&r.status==="completed"&&r.conclusion==="success"&&r.repository?.id===REPO_ID&&r.head_repository?.id===REPO_ID&&r.actor?.id===ACTOR&&(!branch||r.head_branch===branch),"Untrusted or unsuccessful exact-head workflow");
}
function requiredJobs(jobs,kind){
  must(jobs?.total_count===1&&jobs.jobs?.length===1,"Incomplete workflow jobs");
  const j=jobs.jobs[0];must(j.name==="validate"&&j.status==="completed"&&j.conclusion==="success","Required CI job failed");
  const required=["Run node tests/requirement-v3.cjs","Run node tests/approved-inbox.cjs","Run node scripts/validate-approved-inbox.cjs","Prepare public-safe draft / prohibit draft publication","Validate publication request / prohibit merge"];
  for(const name of required)must(j.steps?.some(s=>s.name===name&&s.status==="completed"&&s.conclusion==="success"),"Required CI step missing: "+name);
  if(kind==="intake")must(j.steps?.some(s=>s.name==="Run actions/upload-artifact@v4"&&s.conclusion==="success"),"Preparation artifact not uploaded");
}
function writeState(output,state){fs.mkdirSync(output,{recursive:true});const p=path.join(output,"publication-receipt.json"),tmp=p+".tmp";fs.writeFileSync(tmp,JSON.stringify(state,null,2)+"\n");fs.renameSync(tmp,p);console.log("PUBLICATION_STATE "+state.state)}
function snapshot(ref){return JSON.parse(decodeUtf8(req.read(ref,"docs/knowledge.json")))}
function record(ref,project){const doc=snapshot(ref),registry=JSON.parse(decodeUtf8(req.read(ref,"PROJECTS.json")));const item=registry.projects.find(p=>p.id===project)||null;return {project:doc.projects.find(p=>p.projectId===project||p.id===project)||null,registry:item&&Object.fromEntries(Object.entries(item).filter(([k])=>k!=="knowledgeRevision"))}}
function assertFresh(reviewed,main,project,expectedPath){
  req.git("merge-base","--is-ancestor",reviewed,main);
  if(reviewed===main)return;
  must(canonical(record(reviewed,project))===canonical(record(main,project)),"Relevant project knowledge changed; refresh semantic review, preserve approval");
  const changed=req.git("diff","--name-only","-z",reviewed,main).toString().split("\0").filter(Boolean);
  const relevant=changed.filter(p=>p!==expectedPath&&(p.startsWith("requirements/approved/"+project+"/")||p.startsWith("requirements/greenfield/"+project+"/")||p.startsWith("knowledge/projects/"+project+"/")||p==="docs/project-links/"+project+".json"||p.startsWith("schemas/")||p.startsWith("scripts/")||p.startsWith(".github/workflows/")||/^knowledge\/(APPROVAL_PROTOCOL|UNIFIED_REQUIREMENT|REQUIREMENT_CONTRACT|REQUIREMENT_SERVICE|PUBLICATION_ENGINE)\.md$/.test(p)));
  must(!relevant.length,"Relevant contract or project files changed; refresh semantic review, preserve approval");
}
async function file(api,p,ref){const x=await api("GET","/repos/"+REPO+"/contents/"+encodePath(p)+"?ref="+encodeURIComponent(ref));if(!x)return null;must(x.type==="file"&&x.encoding==="base64"&&typeof x.content==="string","Missing file bytes");const b=buf(x);must(blobSha(b)===x.sha,"Git blob SHA mismatch");return {bytes:b,sha:x.sha}}
async function current(api){const r=await api("GET","/repos/"+REPO+"/git/ref/heads/main");must(r&&req.sha(r.object?.sha),"Cannot resolve main");return r.object.sha}
async function verifySource(api,q,project,main){
  const r=record(main,project).registry,s=q.reviewedSource;
  if(r)must(s&&s.repository===r.source&&s.branch===r.branch,"Registered source review mismatch");
  if(!s)return;
  const x=await api("GET","/repos/"+s.repository+"/git/ref/heads/"+encodePath(s.branch));must(x&&x.object?.sha===s.commit,"Source HEAD changed/unavailable; refresh review, preserve approval");
}
async function prList(api,branch){
  const prs=await api("GET","/repos/"+REPO+"/pulls?state=all&base=main&head="+encodeURIComponent(REPO.split("/")[0]+":"+branch)+"&per_page=100");
  must(Array.isArray(prs)&&prs.length<=1,"Ambiguous prior publication PR");return prs[0]||null;
}
async function prDetails(api,n,expected,head,bytes){
  const root="/repos/"+REPO,p=await api("GET",root+"/pulls/"+n);
  must(p?.head?.repo?.id===REPO_ID&&p.base?.repo?.id===REPO_ID&&p.base.ref==="main"&&p.user?.id===ACTOR&&p.head.sha===head,"PR actor/repo/head mismatch");
  const f=await api("GET",root+"/pulls/"+n+"/files?per_page=100");
  must(p.changed_files===1&&f?.length===1&&f[0].filename===expected&&f[0].status==="added","PR must contain exactly one added approved file");
  const b=await file(api,expected,head);must(b&&b.bytes.equals(bytes)&&b.sha===f[0].sha,"PR blob mismatch");return p;
}
async function prCI(api,pr,head,base,{poll=60,delay=10000}={}){
  const root="/repos/"+REPO;
  for(let i=0;i<poll;i++){
    const x=await api("GET",root+"/actions/workflows/requirement-contracts.yml/runs?event=pull_request&head_sha="+head+"&per_page=100");
    const runs=(x?.workflow_runs||[]).filter(r=>r.head_sha===head&&r.pull_requests?.some(p=>p.number===pr&&p.base?.sha===base));
    const r=runs.sort((a,b)=>b.id-a.id)[0];
    if(r?.status==="completed"){runValid(r,head,"pull_request");requiredJobs(await api("GET",root+"/actions/runs/"+r.id+"/jobs?per_page=100"),"publication");return r.id}
    if(i+1<poll)await sleep(delay);
  }
  throw Error("Exact-head/current-base PR CI not complete; rerun request to resume");
}
function timeProvenance(e){
  return e?.approvalTimeBasis==="verified-at-request"?"Approval time basis: verified-at-request\nOriginal human timestamp: unavailable\nVerified request timestamp: "+e.approvalVerifiedAt+"\nEvidence: https://github.com/"+REPO+"/actions/runs/"+e.approvalEvidenceRunId:null;
}
async function verifiedMerged(api,pr,expected,bytes,approvalEvidence){
  const root="/repos/"+REPO,full=await prDetails(api,pr.number,expected,pr.head.sha,bytes);
  must(full.merged&&full.merged_by?.id===ACTOR&&req.sha(full.merge_commit_sha),"Trusted squash merge not verified");
  const m=await api("GET",root+"/git/commits/"+full.merge_commit_sha);must(m.parents?.length===1,"Not a single-parent squash commit");
  const marker=timeProvenance(approvalEvidence);if(marker)must(m.message?.includes(marker),"Recovery approval timestamp provenance missing from squash commit");
  const base=m.parents[0].sha,ci=await prCI(api,full.number,full.head.sha,base,{poll:1});
  must(await file(api,expected,base)===null,"Approved path already existed before merge");
  const merged=await file(api,expected,full.merge_commit_sha),main=await current(api),live=await file(api,expected,main);
  const cmp=await api("GET",root+"/compare/"+full.merge_commit_sha+"..."+main);
  must(merged&&live&&merged.bytes.equals(bytes)&&live.bytes.equals(bytes)&&["ahead","identical"].includes(cmp?.status),"Merge/main read-back or ancestry mismatch");
  return {state:"PUBLISHED",pr:full.number,head:full.head.sha,ciRunId:ci,mergeCommit:full.merge_commit_sha,mainCommit:main,blobSha:merged.sha};
}
async function publish(api,plan,options={}){
  const {q,draft,bytes,expected,output,approvalEvidence}=plan,root="/repos/"+REPO;
  const self=await api("GET","/user");must(self?.id===ACTOR,"Publication credential is not the authorized account");
  const branch="feature/requirement-approved/"+draft.projectId+"/"+draft.id+"/v"+String(draft.version).padStart(4,"0");
  let pr=await prList(api,branch);if(pr?.merged_at)return verifiedMerged(api,pr,expected,bytes,approvalEvidence);
  must(!pr||pr.state==="open","Prior PR closed; reconcile manually, no duplicate");
  let main=await current(api);
  if(await file(api,expected,main))throw Error("Immutable path already exists; reconcile existing publication, never overwrite");
  assertFresh(q.reviewedMainCommit,main,draft.projectId,expected);await verifySource(api,q,draft.projectId,main);
  let ref=await api("GET",root+"/git/ref/heads/"+encodePath(branch));
  if(!ref){try{await api("POST",root+"/git/refs",{ref:"refs/heads/"+branch,sha:main})}catch(e){ref=await api("GET",root+"/git/ref/heads/"+encodePath(branch));if(!ref)throw e}}
  let candidate=await file(api,expected,branch);
  if(!candidate){
    // Unsafe branch reuse fails closed: write only if branch is still at verified main.
    ref=await api("GET",root+"/git/ref/heads/"+encodePath(branch));must(ref?.object?.sha===main,"Existing publication branch diverged before file creation");
    try{await api("PUT",root+"/contents/"+encodePath(expected),{message:"Publish "+draft.id+" v"+draft.version,content:bytes.toString("base64"),branch})}catch(e){candidate=await file(api,expected,branch);if(!candidate)throw e}
    candidate=await file(api,expected,branch);
  }
  must(candidate&&candidate.bytes.equals(bytes),"Publication branch bytes conflict");
  if(!pr){try{pr=await api("POST",root+"/pulls",{title:"Publish "+draft.id+" v"+draft.version,head:branch,base:"main",body:"Immutable approved V3 requirement; exact payload-bound approval attested by trusted chat publisher."+ (approvalEvidence?"\n\nApproval time basis: "+approvalEvidence.approvalTimeBasis+"\nOriginal human timestamp: "+(approvalEvidence.originalApprovedAt||"unavailable")+"\nVerified request timestamp: "+(approvalEvidence.approvalVerifiedAt||"not used")+"\nEvidence: https://github.com/"+REPO+"/actions/runs/"+approvalEvidence.approvalEvidenceRunId:"")})}catch(e){pr=await prList(api,branch);if(!pr)throw e}}
  let head=(await api("GET",root+"/git/ref/heads/"+encodePath(branch)))?.object?.sha;
  let detail=await prDetails(api,pr.number,expected,head,bytes);
  writeState(output,{state:"PR_OPEN",pr:pr.number,head,expected});
  main=await current(api);assertFresh(q.reviewedMainCommit,main,draft.projectId,expected);await verifySource(api,q,draft.projectId,main);
  const ci=await prCI(api,pr.number,head,main,options);
  writeState(output,{state:"CI_PASSED",pr:pr.number,head,ciRunId:ci});
  must(await current(api)===main,"Main advanced after CI; rerun with current-base validation");
  await verifySource(api,q,draft.projectId,main);
  detail=await prDetails(api,pr.number,expected,head,bytes);must(detail.state==="open"&&!detail.draft,"PR no longer mergeable");
  try{const m=await api("PUT",root+"/pulls/"+pr.number+"/merge",{sha:head,merge_method:"squash",...(timeProvenance(approvalEvidence)?{commit_title:"Publish "+draft.id+" v"+draft.version,commit_message:timeProvenance(approvalEvidence)}:{})});must(m?.merged,"Squash merge rejected")}catch(e){const check=await api("GET",root+"/pulls/"+pr.number);if(!check?.merged)throw e}
  return verifiedMerged(api,pr,expected,bytes,approvalEvidence);
}
function approvalTime(q,intakeRun,requestRun,evidenceRun=requestRun){
  must(req.utc(intakeRun.created_at)&&req.utc(requestRun.created_at)&&req.utc(evidenceRun.created_at),"Verified workflow UTC timestamps missing or invalid");
  const recovered=q.schemaVersion==="1.1"&&q.approvalTimeBasis==="verified-at-request";
  const at=recovered?evidenceRun.created_at:q.approvedAt;
  must(req.utc(at)&&Date.parse(at)>=Date.parse(intakeRun.created_at)&&Date.parse(at)<=Date.parse(requestRun.created_at),"Approval timestamp not within verified preview/request window");
  return {approvalTimeBasis:recovered?"verified-at-request":"observed-human",originalApprovedAt:recovered?null:at,approvalVerifiedAt:recovered?at:null,wireApprovedAt:at,approvalEvidenceRunId:recovered?evidenceRun.id:requestRun.id};
}
async function resolveApprovalTime(api,q,intakeRun,requestRun,main){
  let evidenceRun=requestRun;
  if(q.schemaVersion==="1.1"&&q.approvalEvidenceRunId!==null){
    const root="/repos/"+REPO,id=q.approvalEvidenceRunId;
    evidenceRun=await api("GET",root+"/actions/runs/"+id);
    must(evidenceRun?.id===id&&evidenceRun.head_branch?.startsWith(req.PREFIX)&&id!==requestRun.id,"Untrusted prior approval request");
    runValid(evidenceRun,evidenceRun.head_sha,"push",evidenceRun.head_branch);
    requiredJobs(await api("GET",root+"/actions/runs/"+id+"/jobs?per_page=100"),"request");
    req.git("fetch","--no-tags","origin",evidenceRun.head_sha);
    const prior=req.readRequest(evidenceRun.head_sha,main);
    must(prior.schemaVersion==="1.1"&&prior.mode==="publish"&&prior.approvalTimeBasis==="verified-at-request"&&prior.approvalEvidenceRunId===null&&["intakeCommit","intakeRunId","payloadHash","approvalStatement"].every(k=>prior[k]===q[k]),"Prior request does not attest the same frozen approval");
  }
  return approvalTime(q,intakeRun,requestRun,evidenceRun);
}
async function execute({api,publishApi,event,output}){
  const root="/repos/"+REPO,run=event.workflow_run;
  must(event.repository?.id===REPO_ID&&event.repository.full_name===REPO&&run?.head_branch?.startsWith(req.PREFIX),"Wrong request event/repository");
  // Workflow event is independently checked against REST, not branch content or Git author.
  const requestRun=await api("GET",root+"/actions/runs/"+run.id);runValid(requestRun,run.head_sha,"push",run.head_branch);requiredJobs(await api("GET",root+"/actions/runs/"+run.id+"/jobs?per_page=100"),"request");
  const main=await current(api),head=run.head_sha;
  // Trusted checkout is main. Fetch commits as data only (never checkout or execute request/intake).
  req.git("fetch","--no-tags","origin",main,head);
  if(!req.list(head,"requirement-publication/").length){req.git("merge-base","--is-ancestor",head,main);const idle={state:"AWAITING_REQUEST",authorization:"none"};writeState(output,idle);return idle}
  const q=req.readRequest(head,main);
  const intakeRun=await api("GET",root+"/actions/runs/"+q.intakeRunId);runValid(intakeRun,q.intakeCommit,"push");must(intakeRun.head_branch.startsWith("feature/requirement-intake/"),"Not an intake workflow");
  // Existing intake runs from before engine upgrade lack the request gate. Require prior preparation and actual approved-inbox CI.
  const j=await api("GET",root+"/actions/runs/"+q.intakeRunId+"/jobs?per_page=100");must(j?.total_count===1&&j.jobs[0]?.conclusion==="success"&&["Prepare public-safe draft / prohibit draft publication","Run actions/upload-artifact@v4","Run node scripts/validate-approved-inbox.cjs","Run node tests/requirement-v3.cjs"].every(n=>j.jobs[0].steps?.some(s=>s.name===n&&s.conclusion==="success")),"Intake CI evidence missing");
  req.git("fetch","--no-tags","origin",q.intakeCommit);
  const prep=prepare({head:q.intakeCommit,main:q.reviewedMainCommit,output:path.join(output,"preparation")});
  const draft=JSON.parse(decodeUtf8(req.read(q.intakeCommit,"requirement-intake/draft.json")));
  must(prep.payloadHash===q.payloadHash,"Frozen hash mismatch");
  const expected=v3.expectedPath(draft);
  if(q.mode==="dry-run"){must(draft.projectId==="factory-preparation-smoke","Dry run reserved for synthetic smoke");assertFresh(q.reviewedMainCommit,main,draft.projectId,expected);const done={state:"DRY_RUN_VERIFIED",authorization:"none",intakeCommit:q.intakeCommit,payloadHash:prep.payloadHash};writeState(output,done);return done}
  must(draft.projectId!=="factory-preparation-smoke"&&q.approvalStatement===prep.approvalStatement,"Synthetic or mismatched approval prohibited");
  const approvalEvidence=await resolveApprovalTime(api,q,intakeRun,requestRun,main);
  fs.writeFileSync(path.join(output,"approval-time-evidence.json"),JSON.stringify(approvalEvidence,null,2)+"\n");
  const approved=v3.approve(draft,snapshot(draft.knowledgeCommit),draft.knowledgeCommit,q.approvalStatement,approvalEvidence.wireApprovedAt),bytes=Buffer.from(canonical(approved)+"\n");must(bytes.length<=2*1024*1024,"Approved envelope too large");
  if(!await file(api,expected,main)){assertFresh(q.reviewedMainCommit,main,draft.projectId,expected);await verifySource(api,q,draft.projectId,main)}
  fs.writeFileSync(path.join(output,"approved.json"),bytes);
  writeState(output,{state:"APPROVED_ENVELOPE_READY",expected,payloadHash:q.payloadHash,intakeCommit:q.intakeCommit,approvalEvidence});
  if(!publishApi)throw Error("FACTORY_PUBLISH_TOKEN missing; canonical envelope recoverable, no PR created");
  const receipt=await publish(publishApi,{q,draft,bytes,expected,output,approvalEvidence});writeState(output,{...receipt,payloadHash:q.payloadHash,expected,approvalEvidence});return receipt;
}
module.exports={execute,publish,runValid,requiredJobs,prCI,blobSha,assertFresh,approvalTime,resolveApprovalTime,timeProvenance};
if(require.main===module){const output=process.argv[2]||"publication-output";(async()=>{try{const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,"utf8"));await execute({api:rest(process.env.GITHUB_TOKEN),publishApi:process.env.FACTORY_PUBLISH_TOKEN?rest(process.env.FACTORY_PUBLISH_TOKEN):null,event,output})}
catch(e){fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,"error.txt"),String(e.message).replace(/[\r\n]/g," ")+"\n");console.error("Publication stopped: "+String(e.message).replace(/[\r\n]/g," "));process.exitCode=1}})()}
