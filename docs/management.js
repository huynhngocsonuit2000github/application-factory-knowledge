"use strict";
// Compact public management. Detailed records remain in the immutable approved JSON.
const AtlasManagement=(()=>{
 const jira=typeof module!=="undefined"?require("./jira-sync.js"):AtlasJiraSync;
 const sections=[{id:"roadmap",label:"Status Overview",group:"Management"},{id:"upcoming",label:"Upcoming Features",group:"Management"},{id:"requirements",label:"Approved Requirements",group:"Management"},{id:"history",label:"Approval History",group:"Management"}];
 const pages=new Set(sections.map(s=>s.id));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const short=(v,n=180)=>{const s=String(v??"").replace(/\s+/g," ").trim();return s.length>n?s.slice(0,n-1)+"…":s};
 const latest=records=>{const m=new Map();for(const r of records)if(!m.has(r.id)||m.get(r.id).version<r.version)m.set(r.id,r);return [...m.values()].sort((a,b)=>b.approvedAt.localeCompare(a.approvedAt)||a.id.localeCompare(b.id))};
 const date=s=>String(s??"").slice(0,10);
 const slug=/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
 async function loadKnowledgeSync(projectId,fetcher=fetch){
  if(!slug.test(projectId))return null;
  try{const res=await fetcher("knowledge-sync/"+projectId+".json",{cache:"no-cache",credentials:"omit"});if(res.status===404||!res.ok)return null;return await res.json();}catch{return null;}
 }
 function findProposalSync(ks,r){
  if(!ks||!Array.isArray(ks.proposals))return null;
  return ks.proposals.find(x=>x.requirementId===r.id&&x.version===r.version)||ks.proposals.find(x=>x.requirementId===r.id)||null;
 }
 function state(r,v,error=false,ks=undefined){
  const prop=findProposalSync(ks,r);
  const knowSyncedCount=prop?Number(prop.knowledgeSyncedCount||0):0;
  const knowStatus=prop?.knowledgeSyncStatus||(ks!==undefined?(ks?.knowledgeSyncStatus||"Pending"):null);
  const knowLabel=knowStatus?((prop?knowSyncedCount+" / "+r.tasks.length+" · ":"")+knowStatus):"Not reported";
  if(!v)return {key:"unknown",label:error?"Status unavailable":"Not reported",tone:"neutral",approval:"Approved",mapped:null,done:null,running:null,knowSynced:knowSyncedCount,knowStatus:knowStatus||"Unknown",knowLabel,observedAt:prop?.lastSyncedAt||ks?.lastKnowledgeSyncAt||null,snapshot:null,ks:prop};
  const done=v.tasks.filter(t=>t.status==="Done").length,running=v.tasks.filter(t=>t.status==="In Progress").length;
  const base={approval:"Approved",mapped:v.tasks.length,done,running,knowSynced:knowSyncedCount,knowStatus:knowStatus||"Unknown",knowLabel,observedAt:prop?.lastSyncedAt||v.observedAt,snapshot:v,ks:prop};
  const phase=v.schemaVersion==="1.0"?"complete":v.provisioningState;
  if(phase==="awaiting")return {...base,key:"awaiting",label:"Awaiting Jira",tone:"wait"};
  if(phase==="failed")return {...base,key:"failed",label:"Sync failed (recorded)",tone:"wait"};
  if(phase==="created")return {...base,key:"partial",label:"Jira created · links pending",tone:"wait"};
  if(phase==="partial")return {...base,key:"partial",label:"Partially created",tone:"wait"};
  if(done===r.tasks.length){
   if(ks===undefined)return {...base,key:"done",label:"Done in Jira",tone:"good"};
   if(prop?.knowledgeSyncStatus==="Synced"||prop?.overallStatus==="Completed")return {...base,key:"completed",label:"Completed",tone:"good"};
   return {...base,key:"sync_pending",label:"Implemented — Knowledge Sync Pending",tone:"wait"};
  }
  if(running||done)return {...base,key:"progress",label:"In Progress",tone:"active"};
  return {...base,key:"synced",label:"Jira synced · Pending Implementation",tone:"active"};
 }
 function summary(rows){const count=k=>rows.filter(x=>x.s.key===k).length;return {approved:rows.length,awaiting:count("awaiting"),partial:count("partial")+count("failed"),synced:count("synced")+count("progress"),syncPending:count("sync_pending"),done:count("done")+count("completed"),unknown:count("unknown")}}
 const status=s=>'<span class="mg-status mg-'+s.tone+'">'+esc(s.label)+'</span>';
 const json=r=>'<a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">Approved JSON ↗</a>';
 const route=(p,s)=>"#"+p.id+"/"+s;
 const ask=r=>'<button data-mode="ask" data-target="'+esc(r.id+" v"+r.version)+'">Ask AI</button>';
 function stats(rows){const m=summary(rows);return '<div class="mg-stats">'+[[m.approved,"Approved"],[m.awaiting,"Awaiting Jira"],[m.partial,"Partial / failed"],[m.synced,"In Progress / Queued"],[m.syncPending,"Sync Pending"],[m.done,"Completed"]].map(([n,t])=>'<div class="mg-stat"><b>'+n+'</b><span>'+t+'</span></div>').join("")+'</div>'}
 function next(s){return {unknown:"Check Central / publish status",awaiting:"Review and sync in Central",partial:"Reconcile remaining work",failed:"Retry / reconcile in Central",synced:"Ready for development",progress:"Implementation in progress",sync_pending:"Waiting for Knowledge Sync",done:"Verify implementation / knowledge",completed:"Completed & synced to knowledge"}[s.key]||"Monitor progress"}
 function row({r,s}){const jiraLink=s.snapshot?.jiraProjectUrl?'<a href="'+esc(s.snapshot.jiraProjectUrl)+'" target="_blank" rel="noopener noreferrer">Jira ↗</a>':"";const knowTxt=s.knowLabel||(s.knowStatus||"Pending");return '<tr data-mg-status="'+s.key+'"><td><strong>'+esc(r.title)+'</strong><small>'+esc(s.approval)+' v'+r.version+' · '+esc(date(r.approvedAt))+'</small></td><td>'+esc(s.mapped===null?"— / "+r.tasks.length:s.mapped+" / "+r.tasks.length)+'</td><td>'+esc(s.done===null?"—":s.done+" / "+r.tasks.length)+'</td><td><small>'+esc(knowTxt)+'</small></td><td>'+status(s)+'</td><td><small>'+esc(s.observedAt?date(s.observedAt):"Not published")+'</small><small>'+esc(next(s))+'</small></td><td><div class="mg-actions">'+jiraLink+json(r)+ask(r)+'</div></td></tr>'}
 const table=rows=>'<div class="tablewrap mg-table"><table><thead><tr><th>Proposal</th><th>Jira created</th><th>Implemented</th><th>Knowledge sync</th><th>Overall status</th><th>Last update</th><th>Links</th></tr></thead><tbody>'+rows.map(x=>row(x)).join("")+'</tbody></table></div>';
 const filter=()=>'<label class="mg-filter">Status <select data-mg-filter><option value="all">All</option><option value="awaiting">Awaiting Jira</option><option value="partial">Partial</option><option value="failed">Failed</option><option value="unknown">Not reported</option><option value="synced">Pending Implementation</option><option value="progress">In Progress</option><option value="sync_pending">Knowledge Sync Pending</option><option value="completed">Completed</option><option value="done">Done in Jira</option></select></label>';
 const note='<p class="mg-note">Recorded snapshots from Central. Knowledge Sync Pending means Jira work is Done but centralized knowledge &amp; context packs are not yet confirmed published.</p>';
 function renderPublicationStatus(p,ks){
  if(!ks)return "";
  const pagesLabel=ks.pagesStatus==="verified"?"GitHub Pages verified":"Repo updated ("+(ks.pagesStatus||"pages pending")+")";
  return '<div class="detail-card"><strong>Knowledge feedback status</strong> <span class="tag">'+esc(pagesLabel)+'</span><p>Last knowledge sync: '+esc(ks.lastKnowledgeSyncAt||"Not yet recorded")+(ks.knowledgeRevision?' · Revision '+esc(ks.knowledgeRevision):'')+'</p></div>';
 }
 function render(p,records,states,s,ks=null){
  const current=latest(records).map(r=>({r,s:states.get(r.id+"|"+r.version)||state(r,null,false,ks)})),all=[...records].sort((a,b)=>b.approvedAt.localeCompare(a.approvedAt)||b.version-a.version).map(r=>({r,s:states.get(r.id+"|"+r.version)||state(r,null,false,ks)}));
  if(s==="overview")return '<h2 id="delivery-summary">Delivery &amp; knowledge status</h2>'+stats(current)+renderPublicationStatus(p,ks)+'<p><a href="'+route(p,"roadmap")+'">Open Status Overview ↗</a></p>'+note;
  if(s==="history")return '<h2 id="approval-history">Approval history</h2>'+(all.length?'<div class="tablewrap mg-table"><table><thead><tr><th>Proposal</th><th>Version</th><th>Approved</th><th>Status</th><th>Evidence</th></tr></thead><tbody>'+all.map(({r,s})=>'<tr><td>'+esc(r.title)+'</td><td>v'+r.version+(current.some(x=>x.r.id===r.id&&x.r.version===r.version)?" · Latest":" · Earlier")+'</td><td>'+esc(date(r.approvedAt))+'</td><td>'+status(s)+'</td><td>'+json(r)+'</td></tr>').join("")+'</tbody></table></div>':'<p>No published approvals.</p>')+note;
  if(s==="upcoming"){const open=current.filter(x=>x.s.key!=="done"&&x.s.key!=="completed");return '<h2 id="upcoming-ideas">Upcoming features awaiting full completion &amp; knowledge sync</h2><p class="mg-note">Proposals remain here until all required Jira tickets reach Done and official knowledge is synchronized.</p>'+(open.length?'<div class="mg-upcoming">'+open.map(({r,s})=>'<article class="record-card"><div class="record-top"><strong>'+esc(r.title)+'</strong>'+status(s)+'</div><p>'+esc(short(r.objective))+'</p><small>'+esc(s.done===null?"—":s.done+" / "+r.tasks.length)+' implemented · Knowledge: '+esc(s.knowLabel)+' · '+r.tasks.length+' planned tickets</small><div class="mg-actions">'+ask(r)+json(r)+'</div></article>').join("")+'</div>':'<p>All approved proposals are completed and synchronized to centralized knowledge.</p>')+note}
  return stats(current)+renderPublicationStatus(p,ks)+'<div class="mg-toolbar"><h2 id="proposal-status">'+(s==="requirements"?"Approved proposals":"Proposal status")+'</h2>'+filter()+'</div>'+(current.length?table(current):'<p>No approved proposals published for this application.</p>')+note+(s==="roadmap"?'<p><a href="'+route(p,"upcoming")+'">Upcoming Features ↗</a> · <a href="'+route(p,"history")+'">Approval History ↗</a></p>':'');
 }
 function shell(s){return '<section data-management-page="'+esc(s)+'" aria-live="polite"><p>Loading approval and delivery status…</p></section>'}
 async function mount(root,p,s,loadRecords,loadSnapshot=jira.load,loadSync=loadKnowledgeSync){const el=root.querySelector("[data-management-page]");if(!el)return;try{
  const [records,ks]=await Promise.all([loadRecords(),loadSync(p.projectId)]);const selected=s==="history"?records:latest(records),states=new Map();
  await Promise.all(selected.map(async r=>{try{states.set(r.id+"|"+r.version,state(r,await loadSnapshot(p.projectId,r),false,ks))}catch{states.set(r.id+"|"+r.version,state(r,null,true,ks))}}));
  if(!el.isConnected)return;el.innerHTML=render(p,records,states,s,ks);
  const select=el.querySelector("[data-mg-filter]");if(select)select.addEventListener("change",()=>el.querySelectorAll("[data-mg-status]").forEach(row=>row.hidden=select.value!=="all"&&row.dataset.mgStatus!==select.value));
 }catch(e){if(el.isConnected)el.textContent="Approval inventory unavailable: "+e.message}}
 return {sections,pages,latest,state,summary,render,shell,mount,loadKnowledgeSync};
})();
if(typeof module!=="undefined")module.exports=AtlasManagement;
