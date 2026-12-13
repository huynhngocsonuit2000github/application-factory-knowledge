"use strict";
// Public, read-only projection of Central's reconciled Jira provisioning receipt.
const AtlasJiraSync=(()=>{
 const id=/^REQ-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/,slug=/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/,task=/^TASK-[0-9]{3,}$/;
 const prPattern=/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/[1-9][0-9]*$/,sha40=/^[a-f0-9]{40}$/;
 const exact=(o,keys)=>{if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))throw Error("Unexpected Jira projection fields")};
 const allowedKeys=(o,req,opt)=>{if(!o||typeof o!=="object"||Array.isArray(o))throw Error("Unexpected Jira projection object");const ks=Object.keys(o);if(req.some(k=>!Object.hasOwn(o,k))||ks.some(k=>!req.includes(k)&&!opt.includes(k)))throw Error("Unexpected Jira projection fields")};
 const relative=(project,r)=>{if(!slug.test(project)||!id.test(r.id)||!Number.isSafeInteger(r.version)||r.version<1||r.version>9999)throw Error("Invalid requirement identity");return "jira-sync/"+project+"/"+r.id+"/v"+String(r.version).padStart(4,"0")+".json"};
 function validate(v,project,r){
  const v12=v?.schemaVersion==="1.2",modern=v?.schemaVersion==="1.1"||v12;
  exact(v,["schemaVersion","projectId","requirementId","version","payloadHash","revision","observedAt","jiraProjectUrl","tasks","links",...(modern?["provisioningState"]:[]),...(v12?["implementationProgress"]:[])]);
  if(!["1.0","1.1","1.2"].includes(v.schemaVersion)||v.projectId!==project||v.requirementId!==r.id||v.version!==r.version||v.payloadHash!==r.payloadHash||!/^[a-f0-9]{64}$/.test(v.payloadHash)||!Number.isSafeInteger(v.revision)||v.revision<1)throw Error("Jira projection identity mismatch");
  relative(project,r);
  if(typeof v.observedAt!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v.observedAt)||!Number.isFinite(Date.parse(v.observedAt))||new Date(v.observedAt).toISOString()!==v.observedAt.replace("Z",".000Z"))throw Error("Invalid observation time");
  const m=typeof v.jiraProjectUrl==="string"&&/^https:\/\/([a-z0-9][a-z0-9-]*\.atlassian\.net)\/browse\/([A-Z][A-Z0-9]{1,19})$/.exec(v.jiraProjectUrl);if(!m&&!(modern&&v.jiraProjectUrl===null))throw Error("Invalid public Jira project URL");
  const known=new Set(r.tasks.map(t=>t.id)),expected=new Set(r.tasks.flatMap(t=>t.dependsOn.map(d=>d+"|"+t.id))),seen=new Set(),keys=new Set(),edges=new Set();
  if(!Array.isArray(v.tasks)||!Array.isArray(v.links)||v.tasks.length>known.size||v.links.length>expected.size||(!m&&(v.tasks.length||v.links.length)))throw Error("Invalid provisioning projection");
  const complete=v.tasks.length===known.size&&v.links.length===expected.size;
  if(!modern&&!complete)throw Error("Incomplete provisioning projection");
  if(modern){const state=v.provisioningState;if(!["awaiting","partial","created","failed","complete"].includes(state)||(state==="complete")!==complete||(state==="awaiting"&&(v.tasks.length||v.links.length))||(state==="partial"&&(!v.tasks.length||v.tasks.length===known.size))||(state==="created"&&(v.tasks.length!==known.size||complete)))throw Error("Invalid provisioning state");}
  for(const t of v.tasks){
   if(v12)allowedKeys(t,["taskId","issueKey","status"],["prUrl","mergeCommitSha"]);else exact(t,["taskId","issueKey","status"]);
   if(!task.test(t.taskId)||!known.has(t.taskId)||seen.has(t.taskId)||typeof t.issueKey!=="string"||!new RegExp("^"+m[2]+"-[1-9][0-9]*$").test(t.issueKey)||keys.has(t.issueKey)||!["To Do","In Progress","Done","Other"].includes(t.status))throw Error("Invalid task mapping");
   if(v12){if(t.prUrl!=null&&(typeof t.prUrl!=="string"||!prPattern.test(t.prUrl)))throw Error("Invalid public PR URL");if(t.mergeCommitSha!=null&&(typeof t.mergeCommitSha!=="string"||!sha40.test(t.mergeCommitSha)))throw Error("Invalid merge commit SHA");}
   seen.add(t.taskId);keys.add(t.issueKey)
  }
  for(const l of v.links){exact(l,["blocks","blocked"]);const k=l.blocks+"|"+l.blocked;if(!expected.has(k)||edges.has(k)||!seen.has(l.blocks)||!seen.has(l.blocked))throw Error("Incorrect dependency link");edges.add(k)}
  if(v12){exact(v.implementationProgress,["total","done","inProgress","todo","percent"]);const ip=v.implementationProgress;if([ip.total,ip.done,ip.inProgress,ip.todo,ip.percent].some(n=>!Number.isSafeInteger(n)||n<0)||ip.percent>100)throw Error("Invalid implementationProgress");}
  return v;
 }
 async function load(project,r,fetcher=fetch){const response=await fetcher(relative(project,r),{cache:"no-cache",credentials:"omit"});if(response.status===404)return null;if(!response.ok)throw Error("Jira snapshot unavailable (HTTP "+response.status+")");const text=await response.text();if(new TextEncoder().encode(text).length>65536)throw Error("Snapshot exceeds limit");return validate(JSON.parse(text),project,r)}
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function placeholder(r){return '<div class="detail-card jira-snapshot" data-jira-requirement="'+esc(r.id)+'" data-jira-version="'+esc(r.version)+'" aria-live="polite">Loading Jira sync snapshot…</div>'}
 function render(v,r){if(v?.schemaVersion!=="1.0"&&v?.provisioningState!=="complete"&&v){return '<h3>Jira synchronization</h3><p>Recorded status: '+esc(v.provisioningState)+' · '+v.tasks.length+' / '+r.tasks.length+' issues mapped.</p>';}if(!v)return '<h3>Jira synchronization</h3><p>No published Jira sync snapshot. Actual provisioning status is unknown.</p>';const counts=["To Do","In Progress","Done","Other"].map(s=>[s,v.tasks.filter(t=>t.status===s).length]),byId=new Map(v.tasks.map(t=>[t.taskId,t])),base=v.jiraProjectUrl.slice(0,v.jiraProjectUrl.lastIndexOf("/")+1),hasPr=v.tasks.some(t=>t.prUrl||t.mergeCommitSha);
 return '<div class="record-top"><strong>Jira sync completed (recorded)</strong><span class="tag">Revision '+v.revision+(v.implementationProgress?' · '+v.implementationProgress.done+'/'+v.implementationProgress.total+' Done':'')+'</span></div><p>Last verified by Central: '+esc(v.observedAt)+' · Snapshot, not live Jira status.</p><div class="stats plan-stats">'+[[v.tasks.length+" / "+r.tasks.length,"Issues mapped"],[v.links.length,"Dependency links"],...counts.map(([s,n])=>[n,s])].map(([n,s])=>'<div class="stat"><b>'+esc(n)+'</b><span>'+esc(s)+'</span></div>').join("")+'</div><p><a href="'+esc(v.jiraProjectUrl)+'" target="_blank" rel="noopener noreferrer">Open Jira project ↗</a></p><div class="tablewrap"><table><thead><tr><th>Approved task</th><th>Jira issue</th><th>Status at sync</th><th>Blocked by</th>'+(hasPr?'<th>PR &amp; merge commit</th>':'')+'</tr></thead><tbody>'+r.tasks.map(t=>{const j=byId.get(t.id);const prCell=hasPr?('<td>'+(j.prUrl?'<a href="'+esc(j.prUrl)+'" target="_blank" rel="noopener noreferrer">PR ↗</a>':'—')+(j.mergeCommitSha?' <code>'+esc(j.mergeCommitSha.slice(0,7))+'</code>':'')+'</td>'):'';return '<tr><td><code>'+esc(t.id)+'</code><br>'+esc(t.title)+'</td><td><a href="'+esc(base+j.issueKey)+'" target="_blank" rel="noopener noreferrer">'+esc(j.issueKey)+' ↗</a></td><td>'+esc(j.status)+'</td><td>'+esc(t.dependsOn.map(d=>byId.get(d).issueKey).join(", ")||"None")+'</td>'+prCell+'</tr>'}).join("")+'</tbody></table></div>';
 }
 async function mount(root,project,records){const lookup=new Map(records.map(r=>[r.id+"|"+r.version,r]));await Promise.all(Array.from(root.querySelectorAll("[data-jira-requirement]")).map(async el=>{const r=lookup.get(el.dataset.jiraRequirement+"|"+el.dataset.jiraVersion);if(!r)return;try{const v=await load(project,r);if(el.isConnected)el.innerHTML=render(v,r)}catch(e){if(el.isConnected)el.textContent="Jira snapshot unavailable: "+e.message}}))}
 return {relative,validate,load,placeholder,render,mount};
})();
if(typeof module!=="undefined")module.exports=AtlasJiraSync;
