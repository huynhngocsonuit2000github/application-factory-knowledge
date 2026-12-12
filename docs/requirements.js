"use strict";
// Read-only public inbox browser. No execution, Jira or authorization claims.
const AtlasRequirements=(()=>{
 const repo="huynhngocsonuit2000github/application-factory-knowledge",api="https://api.github.com/repos/"+repo,raw="https://raw.githubusercontent.com/"+repo;
 const sha=/^[a-f0-9]{40}$/;
 const pathPattern=/^requirements\/(approved|greenfield)\/([a-z0-9-]+)\/(REQ-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})\/v([0-9]{4})\.json$/;
 const str=x=>typeof x==="string"&&x.trim().length>0;
 async function get(url,fetcher){const r=await fetcher(url,{cache:"no-cache",credentials:"omit"});if(!r.ok)throw Error("Public GitHub request failed (HTTP "+r.status+").");return r}
 function projectRows(entries,projectId){if(!Array.isArray(entries))throw Error("Invalid GitHub tree.");return entries.filter(e=>e.type==="blob"&&["requirements/approved/","requirements/greenfield/"].some(root=>e.path.startsWith(root+projectId+"/"))&&e.path.endsWith(".json")).map(e=>{const m=pathPattern.exec(e.path);if(!m||m[2]!==projectId||!Number(m[4])||e.size>2097152)throw Error("Unexpected approved inbox path or size.");return {...e,match:m}})}
 function summarize(v,e,commit){const m=e.match;if((m[1]==="greenfield"?v.schemaVersion!=="greenfield-1.0"||v.executionEligible!==false:!["2.0","3.0"].includes(v.schemaVersion))||v.status!=="approved"||v.projectId!==m[2]||v.id!==m[3]||v.version!==Number(m[4])||!str(v.title)||!str(v.objective)||!Array.isArray(v.tasks)||!v.tasks.length||!str(v.approval?.approvedAt)||!(/^[a-f0-9]{64}$/).test(v.payloadHash)||v.approval.approvedPayloadHash!==v.payloadHash||v.approval.statement!==(m[1]==="greenfield"?"APPROVE GREENFIELD ":"APPROVE ")+v.id+" v"+v.version+" sha256:"+v.payloadHash)throw Error("Unexpected approved requirement envelope: "+e.path);
  const ids=new Set(v.tasks.map(t=>t.id));if(ids.size!==v.tasks.length||v.tasks.some(t=>!/^TASK-[0-9]{3,}$/.test(t.id)||!str(t.title)||!str(t.deliverable)||!Array.isArray(t.dependsOn)||t.dependsOn.some(d=>!ids.has(d))))throw Error("Invalid feature task summary.");
  return {id:v.id,version:v.version,payloadHash:v.payloadHash,title:v.title,objective:v.objective,approvedAt:v.approval.approvedAt,tasks:v.tasks.map(t=>({id:t.id,title:t.title,deliverable:t.deliverable,dependsOn:t.dependsOn})),url:"https://github.com/"+repo+"/blob/"+commit+"/"+e.path};
 }
 async function load(projectId,fetcher=fetch){if(!/^[a-z0-9-]+$/.test(projectId))throw Error("Invalid project ID.");
  const ref=await (await get(api+"/commits/main",fetcher)).json();const commit=ref.sha,treeSha=ref.commit?.tree?.sha;if(!sha.test(commit)||!sha.test(treeSha))throw Error("Invalid GitHub commit reference.");
  const tree=await (await get(api+"/git/trees/"+treeSha+"?recursive=1",fetcher)).json();if(tree.truncated)throw Error("GitHub tree is incomplete; use repository link.");
  const entries=projectRows(tree.tree,projectId),rows=[];
  for(let i=0;i<entries.length;i+=8){rows.push(...await Promise.all(entries.slice(i,i+8).map(async e=>{const r=await get(raw+"/"+commit+"/"+e.path,fetcher);const body=await r.text();if(new TextEncoder().encode(body).length>2097152)throw Error("Approved file exceeds size limit.");return summarize(JSON.parse(body),e,commit)})))}
  rows.sort((a,b)=>a.id===b.id?b.version-a.version:b.approvedAt.localeCompare(a.approvedAt)||a.id.localeCompare(b.id));return {commit,rows};
 }
 return {load,projectRows,summarize};
})();
if(typeof module!=="undefined")module.exports=AtlasRequirements;
