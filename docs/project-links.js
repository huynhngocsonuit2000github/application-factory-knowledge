"use strict";
// Public display metadata only; never a source pin, registry entry, or execution authorization.
const AtlasProjectLinks=(()=>{
 const idPattern=/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
 const own=(o,k)=>Object.hasOwn(o,k);
 function exact(o,keys){if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!own(o,k)))throw Error("Unexpected metadata fields")}
 function validate(v,id){
  exact(v,["schemaVersion","projectId","revision","status","updatedAt","source","jira","executionEligible"]);
  if(v.schemaVersion!=="1.0"||v.projectId!==id||!idPattern.test(id)||!Number.isSafeInteger(v.revision)||v.revision<1||v.status!=="onboarded"||v.executionEligible!==false)throw Error("Invalid project metadata");
  if(typeof v.updatedAt!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v.updatedAt)||!Number.isFinite(Date.parse(v.updatedAt))||new Date(v.updatedAt).toISOString()!==v.updatedAt.replace("Z",".000Z"))throw Error("Invalid metadata timestamp");
  if(v.source!==null){exact(v.source,["url","branch"]);if(typeof v.source.url!=="string"||!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(v.source.url)||v.source.url.split("/").slice(-2).some(x=>x==="."||x==="..")||typeof v.source.branch!=="string"||!/^[A-Za-z0-9][A-Za-z0-9._/-]{0,199}$/.test(v.source.branch)||v.source.branch.includes("..")||v.source.branch.includes("//")||v.source.branch.endsWith("/"))throw Error("Invalid public source link")}
  if(v.jira!==null){exact(v.jira,["url"]);if(typeof v.jira.url!=="string"||!/^https:\/\/[a-z0-9][a-z0-9-]*\.atlassian\.net\/browse\/[A-Z][A-Z0-9]{1,19}$/.test(v.jira.url))throw Error("Invalid public Jira project link")}
  return v;
 }
 async function load(id,fetcher=fetch){if(!idPattern.test(id))throw Error("Invalid project ID");const res=await fetcher("project-links/"+id+".json",{cache:"no-cache",credentials:"omit"});if(res.status===404)return null;if(!res.ok)throw Error("Metadata unavailable (HTTP "+res.status+")");return validate(await res.json(),id)}
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function render(p){const v=p.links;if(p.linksError)return '<div class="notice">Project link metadata unavailable. No onboarding status inferred.</div>';if(!v)return "";validate(v,p.projectId);
  return '<section class="detail-card project-links"><h2 id="project-links">Project connections</h2><p>Onboarding recorded by Factory Central · '+esc(v.updatedAt)+'</p><div class="record-grid">'+(v.source?'<article class="record-card"><h3>GitHub source repository</h3><a href="'+esc(v.source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(v.source.url)+' ↗</a><p>Branch: '+esc(v.source.branch)+'</p></article>':'<article class="record-card"><h3>GitHub source</h3><p>Link not published.</p></article>')+(v.jira?'<article class="record-card"><h3>Jira project</h3><a href="'+esc(v.jira.url)+'" target="_blank" rel="noopener noreferrer">Open Jira project ↗</a></article>':'<article class="record-card"><h3>Jira project</h3><p>Link not published.</p></article>')+'</div><p>Public metadata only. Source snapshot, Jira provisioning and execution authorization are separate.</p></section>';
 }
 // Group operational onboarding separately from source-snapshot availability.
 function intakeStatus(p){if(p.linksError)return "Unknown";if(p.links?.status==="onboarded")return "Onboarded";return "Planned"}
 function selector(registered,intake){
  const seen=new Set(registered.map(p=>p.projectId)),unique=[];
  for(const p of intake){if(!seen.has(p.projectId)){seen.add(p.projectId);unique.push(p)}}
  const option=(p,suffix="")=>'<option value="'+esc(p.id)+'">'+esc(p.name)+esc(suffix)+'</option>';
  const group=(label,options)=>options.length?'<optgroup label="'+label+'">'+options.join("")+'</optgroup>':"";
  return group("Registered projects",[...registered.map(p=>option(p)),...unique.filter(p=>intakeStatus(p)==="Onboarded").map(p=>option(p," · Onboarded"))])+group("Planned projects",unique.filter(p=>intakeStatus(p)==="Planned").map(p=>option(p," · Planned")))+group("Onboarding status unknown",unique.filter(p=>intakeStatus(p)==="Unknown").map(p=>option(p," · Unknown")));
 }
 return {validate,load,render,intakeStatus,selector};
})();
if(typeof module!=="undefined")module.exports=AtlasProjectLinks;
