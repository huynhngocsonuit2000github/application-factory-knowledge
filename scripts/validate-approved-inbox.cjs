"use strict";
const {execFileSync}=require("node:child_process");
const {parseApprovedBytes,validate,hash,schemas,expectedPath}=require("./requirement-v2.cjs");
const ROOT="requirements/approved/", GREEN="requirements/greenfield/";
const greenfield=require("./greenfield.cjs"),v3=require("./requirement-v3.cjs"),design=require("./design-artifacts.cjs");
const SAMPLE_ID="REQ-12345678-1234-4234-8234-123456789abc";
const isCandidate=p=>[ROOT,GREEN].some(root=>p.startsWith(root)&&p!==root+"README.md");
function validateEntries(entries,resolveSnapshot){
  const versions=new Map(),projects=new Map(),types=new Map();
  for(const [path,bytes] of entries){
    if(!isCandidate(path))continue;
    if(bytes.length>2*1024*1024)throw Error("Requirement exceeds 2 MiB: "+path);
    const v=parseApprovedBytes(bytes);
    if(v.id===SAMPLE_ID)throw Error("Reserved synthetic example ID");
    const green=path.startsWith(GREEN);
    if(path!==(green?greenfield.expectedPath(v):expectedPath(v)))throw Error("Incorrect approved path: "+path);
    const snapshot=resolveSnapshot(v.knowledgeCommit);
    if(green)greenfield.validate(v,snapshot,v.knowledgeCommit);else if(v.schemaVersion==="3.0")v3.validate(v,snapshot,v.knowledgeCommit);else validate(v,snapshot,v.knowledgeCommit,hash,schemas);
    if(!types.has(v.id))types.set(v.id,new Map());types.get(v.id).set(v.version,v.schemaVersion);
    if(projects.has(v.id)&&projects.get(v.id)!==v.projectId)throw Error("Requirement ID reused across projects");
    projects.set(v.id,v.projectId);
    if(!versions.has(v.id))versions.set(v.id,new Set());
    const set=versions.get(v.id);if(set.has(v.version))throw Error("Duplicate version");set.add(v.version);
  }
  for(const [id,set] of versions)for(const v of set)if(v>1&&!set.has(v-1))throw Error("Missing predecessor for "+id+" v"+v);
  for(const [id,byVersion] of types){let prev;for(const [,type] of [...byVersion].sort((a,b)=>a[0]-b[0])){if(prev&&prev!==type&&type!=="3.0")throw Error("Invalid contract version transition for "+id);prev=type;}}
  return [...versions.values()].reduce((n,s)=>n+s.size,0);
}
function checkChanges(changes,publicationPR){
  const relevant=changes.filter(x=>isCandidate(x.path));
  for(const x of relevant)if(x.status!=="A")throw Error("Approved inbox is append-only: "+x.path);
  if(publicationPR&&relevant.length&&(relevant.length!==1||changes.length!==1))throw Error("Publication PR must add exactly one approved file and no other changes");
  return relevant.length;
}
function checkNewContracts(changes,read){for(const x of changes.filter(x=>isCandidate(x.path))){if(x.status!=="A"||x.path.startsWith(GREEN)||parseApprovedBytes(read(x.path)).schemaVersion!=="3.0")throw Error("New publications must use unified V3 approved inbox");}}
function git(args){return execFileSync("git",args,{maxBuffer:32*1024*1024,stdio:["ignore","pipe","pipe"]})}
function run(){
  const list=git(["ls-tree","-r","--name-only","-z","HEAD","--",ROOT,GREEN]).toString("utf8").split("\0").filter(Boolean);
  const entries=list.filter(isCandidate).map(p=>[p,git(["show","HEAD:"+p])]);
  const n=validateEntries(entries,sha=>{
    if(!/^[a-f0-9]{40}$/.test(sha)||git(["cat-file","-t",sha]).toString().trim()!=="commit")throw Error("Invalid snapshot commit");
    git(["merge-base","--is-ancestor",sha,"HEAD"]);
    return JSON.parse(git(["show",sha+":docs/knowledge.json"]).toString("utf8"));
  });
  const base=process.env.INBOX_BASE_SHA;
  const pr=process.env.INBOX_PUBLICATION_PR==="true";
  if(pr&&(!base||!(/^[a-f0-9]{40}$/.test(base))))throw Error("Missing PR base SHA");
  if(base&&!/^0{40}$/.test(base)){
    if(!/^[a-f0-9]{40}$/.test(base))throw Error("Invalid base SHA");
    const parts=git(["diff","--name-status","--no-renames","-z",base,"HEAD"]).toString("utf8").split("\0").filter(Boolean);
    if(parts.length%2)throw Error("Unexpected Git diff format");
    const changes=[];for(let i=0;i<parts.length;i+=2)changes.push({status:parts[i],path:parts[i+1]});
    checkChanges(changes,pr);
    checkNewContracts(changes,p=>git(["show","HEAD:"+p]));
    for(const change of changes.filter(x=>isCandidate(x.path)&&x.status==="A")){
      const v=parseApprovedBytes(git(["show","HEAD:"+change.path]));
      if(v.schemaVersion==="3.0")design.validateDesignPlan(v,p=>design.pinnedRead(v.knowledgeCommit,p),design.pinnedHasContract(v.knowledgeCommit));
    }
  }
  console.log("PASS: "+n+" approved and greenfield inbox versions; content and append-only checks only, no provenance authorization.");
}
module.exports={validateEntries,checkChanges,checkNewContracts};
if(require.main===module){try{run()}catch(e){console.error(e.message);process.exitCode=1}}
