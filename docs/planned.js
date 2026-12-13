"use strict";
// Presentation only. All project-specific facts originate in approved intake records.
const AtlasPlanned=(()=>{
 const managementUI=typeof module!=="undefined"?require("./management.js"):AtlasManagement;
 const editorial=typeof module!=="undefined"?require("./planned-knowledge.js"):AtlasPlannedKnowledge;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const sections=[
 ["overview","Overview","Workspace"],["workspace","AI Owner Workspace","Workspace"],
 ["product","Product & Features","Product"],["journeys","User Stories & Rules","Product"],
 ["architecture","System Architecture","Technical"],
 ["engineering","Components & Modules","Technical"],["interfaces","API & Integrations","Technical"],
 ["data","Database & State","Technical"],["quality","Quality & Tests","Technical"],
 ...managementUI.sections.map(s=>[s.id,s.label,s.group])
 ].map(([id,label,group])=>({id,label,group}));
 const route=(p,s)=>"#"+p.id+"/"+s,tag=s=>'<span class="tag">'+esc(s)+'</span>',h=(id,t)=>'<h2 id="'+esc(id)+'">'+esc(t)+'</h2>';
 const list=a=>'<ul class="plan-list">'+a.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>';
 const panel=(title,body)=>'<article class="detail-card"><h3>'+esc(title)+'</h3>'+body+'</article>';
 const link=r=>'<a class="evidence-link" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">Approved JSON ↗</a>';
 const empty=s=>'<p class="plan-empty">'+esc(s)+'</p>';
 const stats=a=>'<div class="stats plan-stats">'+a.map(([n,t])=>'<div class="stat"><b>'+esc(n)+'</b><span>'+esc(t)+'</span></div>').join("")+'</div>';
 function task(t){return '<details class="record-card plan-task"><summary><code>'+esc(t.id)+'</code> · '+esc(t.title)+'</summary><p>'+esc(t.description)+'</p><p><strong>Deliverable:</strong> '+esc(t.deliverable)+'</p><p><strong>Prerequisites:</strong> '+esc(t.dependsOn.join(", ")||"None")+'</p><h4>Scope</h4>'+list(t.scope)+'<h4>Technical requirements</h4>'+list(t.technicalRequirements)+'<h4>Acceptance criteria</h4>'+list(t.acceptanceCriteria)+'<h4>Tests</h4>'+list(t.tests)+'<div class="tags">'+t.moduleIds.map(tag).join("")+'</div></details>'}
 function metrics(p){return {tickets:p.latest.reduce((n,r)=>n+r.tasks.length,0),edges:p.latest.reduce((n,r)=>n+r.tasks.reduce((m,t)=>m+t.dependsOn.length,0),0),waves:Math.max(0,...p.latest.map(r=>r.waves.length)),modules:new Set(p.latest.flatMap(r=>r.modules)).size,features:p.latest.reduce((n,r)=>n+r.functionalRequirements.length,0)}}
 function waves(r){return '<div class="plan-wave-grid">'+r.waves.map((w,i)=>'<article class="record-card"><div class="record-top"><strong>Wave '+(i+1)+'</strong>'+tag(w.length+" tasks")+'</div>'+w.map(id=>{const t=r.tasks.find(t=>t.id===id);return '<p><code>'+esc(id)+'</code><br>'+esc(t.title)+'</p>'}).join("")+'</article>').join("")+'</div>'}
 function graph(r,index){
  const w=220,hh=64,gap=24,step=114,pad=26,cols=Math.max(...r.waves.map(a=>a.length)),width=Math.max(320,cols*(w+gap)-gap+pad*2),height=r.waves.length*step+pad*2;
  const nodes=new Map();r.waves.forEach((wave,i)=>{const left=(width-(wave.length*(w+gap)-gap))/2;wave.forEach((id,j)=>nodes.set(id,{x:left+j*(w+gap),y:pad+i*step,t:r.tasks.find(t=>t.id===id)}))});
  const marker="plan-arrow-"+index;
  const edges=r.tasks.flatMap(t=>t.dependsOn.map(d=>{const a=nodes.get(d),b=nodes.get(t.id),x=a.x+w/2,y=a.y+hh,x2=b.x+w/2,y2=b.y,mid=y+Math.min(20,(y2-y)/2);return '<path class="plan-edge" d="M'+x+' '+y+' V'+mid+' H'+x2+' V'+y2+'" marker-end="url(#'+marker+')"><title>'+esc(d+" blocks "+t.id)+'</title></path>'})).join("");
  const boxes=[...nodes.values()].map(({x,y,t})=>{const label=t.title.length>29?t.title.slice(0,27)+"…":t.title;return '<g class="plan-node"><title>'+esc(t.id+" — "+t.title)+'</title><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="9"/><text x="'+(x+12)+'" y="'+(y+22)+'" class="plan-node-id">'+esc(t.id)+'</text><text x="'+(x+12)+'" y="'+(y+43)+'">'+esc(label)+'</text></g>'}).join("");
  return '<div class="diagram plan-diagram"><div class="diagramhead"><h3>Task dependency graph · '+r.tasks.length+' nodes / '+r.tasks.reduce((n,t)=>n+t.dependsOn.length,0)+' edges</h3><span class="tag">Prerequisite → dependent</span></div><div class="canvas"><svg role="img" aria-label="Planned task dependency graph" viewBox="0 0 '+width+' '+height+'" style="width:'+width+'px;min-width:'+width+'px"><defs><marker id="'+marker+'" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--accent)"/></marker></defs>'+edges+boxes+'</svg></div><div class="diagramfoot">Scroll to explore. Graph represents planned task prerequisites, not source-code dependencies or actual scheduling.</div></div>';
 }
 function cleanText(t){return typeof t==="string"&&!/\bTASK[-\s]?\d+\b|\bJira\b|\bRunner\b|\bWorkers?\b|\btask-level\b|\bPRs?\b|\bexecution waves?\b|\bfile ownership\b|\bmerged prerequisites\b|\b(?:each|every)\s+task\b|\b\d{3},\s*\d{3}\b/i.test(t)}
 function design(r){const d=editorial[r.projectId];if(d&&d.hash===r.payloadHash)return d;
  const features=r.functionalRequirements.filter(cleanText).map((f,i)=>{const m=/^(FR[-\s]?\d+)\s*[:—–-]\s*(.+)$/i.exec(f),body=m?m[2]:f,parts=body.split(/:\s+/);return [m?m[1]:"FR entry "+(i+1),parts.length>1?parts[0]:body.split(/[.!?]/)[0],parts.length>1?parts.slice(1).join(": "):body]});
  const evidence=r.technicalRequirements.filter(cleanText);
  const text=evidence.join(" ");
  const layers=[];
  for(const [role,patterns] of [["Presentation",[/\bAngular\b/i,/\bReact\b/i,/\bVue\b/i,/\bSvelte\b/i]],["Application",[/\bASP\.NET Core\b/i,/\bNode\.js\b/i,/\bFastAPI\b/i,/\bSpring Boot\b/i,/\bDjango\b/i]],["Persistence",[/\bSQLite\b/i,/\bPostgreSQL\b/i,/\bMySQL\b/i,/\bSQL Server\b/i,/\bMongoDB\b/i]],["Deployment",[/\bDocker Compose\b/i,/\bKubernetes\b/i,/\bDocker\b/i]]]){
   const match=patterns.map(re=>text.match(re)?.[0]).find(Boolean);if(match)layers.push([role,match,"Technology named in approved technical requirements."]);
  }
  return {features,stories:features.map(([id,title,body])=>[title,"As a user, I want to "+body.charAt(0).toLowerCase()+body.slice(1),"Derived from "+id+"; detailed workflow is not specified."]),layers,notes:evidence,components:r.modules.map(m=>[m.replace(/-/g," "),"Proposed module; responsibility details have not been separately documented."]),apis:[],entities:[],state:evidence.filter(t=>/\b(database|storage|persistence|entity|schema|state|sqlite|postgresql|localstorage)\b/i.test(t)),relationships:[]};
 }
 const docHeader=(r,i)=>h("intake-"+i,r.title)+'<p class="plan-doc-source">Planned design · '+link(r)+'</p>';
 function architecture(d){if(!d.layers.length)return empty("System architecture is not yet documented in the approved design.");
  return '<div class="plan-system">'+d.layers.map(([role,name,desc],i)=>'<div class="plan-system-node"><span class="eyebrow">'+esc(role)+'</span><h3>'+esc(name)+'</h3><p>'+esc(desc)+'</p></div>'+(i<d.layers.length-1?'<div class="plan-system-connector" aria-hidden="true">↓</div>':'')).join("")+'</div><p class="plan-empty">Conceptual technology layers, not a verified runtime topology.</p>';
 }
 function components(d){return '<div class="record-grid">'+d.components.map(([name,desc])=>'<article class="record-card"><h3>'+esc(name)+'</h3><p>'+esc(desc)+'</p></article>').join("")+'</div>'}
 function featureCards(d){return '<div class="record-grid">'+d.features.map(([id,name,desc])=>'<article class="record-card"><div class="record-top"><code>'+esc(id)+'</code></div><h3>'+esc(name)+'</h3><p>'+esc(desc)+'</p></article>').join("")+'</div>'}
 function table(headers,rows){return '<div class="tablewrap"><table><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>'}
 function recordHeader(r,i){return h("intake-"+i,r.title)+'<div class="plan-record-meta">'+tag("Approved planning")+tag("v"+r.version)+'<code>'+esc(r.id)+'</code> '+link(r)+'</div>'}
 function overview(p){const m=metrics(p);return managementUI.shell("overview")+(typeof AtlasProjectLinks!=="undefined"?AtlasProjectLinks.render(p):"")+stats([[m.features,"Functional requirements"],[m.modules,"Proposed modules"]])+h("capabilities","What the application does")+p.latest.map(r=>featureCards(design(r))).join("")+h("explore","Explore project documentation")+'<div class="grid">'+sections.filter(s=>s.id!=="overview"&&s.group!=="Management").map(s=>'<a class="tile" href="'+route(p,s.id)+'"><span class="eyebrow">'+esc(s.group)+'</span><h3>'+esc(s.label)+'</h3><p>Explore product and design ↗</p></a>').join("")+'</div>'+h("management","Delivery management")+'<p>Approved requirements, implementation tickets and execution dependencies are kept separate from product documentation.</p><a class="primary" href="'+route(p,"roadmap")+'">Open Management ↗</a>'}
 function content(p,s){
  if(s==="overview")return overview(p);
  if(managementUI.pages.has(s))return managementUI.shell(s);
  if(s==="workspace")return h("discuss","Discuss the product or design")+'<div class="record-grid">'+[["ask","Ask about the application"],["product","Discuss product scope"],["technical","Review technical design"],["change","Plan a new change"]].map(([mode,title])=>'<article class="record-card"><h3>'+title+'</h3><p>Copy a prompt with approved knowledge links.</p><button class="primary" data-mode="'+mode+'">Copy AI prompt ↗</button></article>').join("")+'</div>';
  if(s==="history")return h("versions","Published requirement history")+'<div class="timeline">'+p.records.map(r=>'<div class="milestone">'+tag("v"+r.version)+'<h3>'+esc(r.title)+'</h3><p>'+esc(r.approvedAt)+' · '+r.tasks.length+' planned tickets</p><code>'+esc(r.id)+'</code><p>'+link(r)+'</p></div>').join("")+'</div>';
  const management=["flows","roadmap","requirements"].includes(s);
  return (s==="requirements"?p.records:p.latest).map((r,i)=>{
   const d=design(r);let body="";
   switch(s){
    case "product":body=panel("Objective",'<p>'+esc(r.objective)+'</p>')+panel("Scope",list(r.scope.filter(cleanText)))+h("features-"+i,"Features")+featureCards(d)+panel("Out of scope",list(r.outOfScope.filter(cleanText)));break;
    case "journeys":body='<p>Illustrative user stories derived from approved capabilities; no additional scope is implied.</p>'+d.stories.map(([title,story,flow])=>panel(title,'<p>'+esc(story)+'</p><strong>User flow</strong><p>'+esc(flow)+'</p>')).join("")+panel("Business acceptance rules",list(r.acceptanceCriteria.filter(cleanText)));break;
    case "architecture":body=h("system-"+i,"Conceptual architecture")+architecture(d)+panel("Design principles",list(d.notes))+panel("Evidence boundary",empty("Proposed design. Source structure and runtime behavior are not verified."));break;
    case "engineering":body=h("components-"+i,"Component responsibilities")+components(d);break;
    case "interfaces":body=(d.apis.length?table(["Method","Capability","Contract behavior"],d.apis):panel("API design evidence",list(d.notes.filter(t=>/\b(api|rest|endpoint|http|contract|integration)\b/i.test(t)))))+panel("Contract boundary",empty("Only documented methods and behavior are shown. Exact route paths and schemas not explicitly specified remain open."));break;
    case "data":body=d.entities.map(e=>panel(e.name,table(["Field","Type / constraint","Purpose"],e.fields))).join("")+(d.relationships.length?panel("Logical relationships",table(["From","To","Relationship"],d.relationships)):"")+panel("Persistence & state",d.state.length?list(d.state):empty("Data model details are not yet documented."));break;
    case "quality":body=panel("Business acceptance criteria",list(r.acceptanceCriteria.filter(cleanText)))+panel("System testing strategy",list(r.testingRequirements.filter(cleanText)))+panel("Verification status",empty("Tests are planned; actual results require implementation evidence."));break;
    case "flows":body=graph(r,i)+h("waves-"+i,"Dependency waves")+waves(r);break;
    case "roadmap":{const m=metrics({latest:[r]});body=stats([[m.tickets,"Planned tickets"],[m.edges,"Dependencies"],[m.waves,"Execution waves"]])+panel("Delivery status",empty("Published Jira snapshots appear above when available. Worker progress is not inferred."))+waves(r)+panel("Planning boundary",empty("Waves represent prerequisites, not dates or actual progress."));break;}
    case "requirements":body=panel("Scope & functional requirements",list(r.scope)+list(r.functionalRequirements))+panel("Out of scope",list(r.outOfScope))+panel("Technical requirements",list(r.technicalRequirements))+panel("Acceptance & tests",list(r.acceptanceCriteria)+list(r.testingRequirements))+graph(r,i)+h("tickets-"+i,"Ticket details")+r.tasks.map(task).join("");break;
   }return (management?recordHeader(r,i):docHeader(r,i))+((["requirements","roadmap"].includes(s)&&typeof AtlasJiraSync!=="undefined")?AtlasJiraSync.placeholder(r):"")+body;
  }).join("");
 }
 function render(p,s){const selected=sections.find(x=>x.id===(s==="flows"?"roadmap":s))||sections[0];if(managementUI.pages.has(selected.id))return '<div class="crumb">Applications / '+esc(p.name)+' / Management</div><h1>'+esc(selected.label)+'</h1><p>'+esc(p.name)+' · Approval and delivery overview</p>'+managementUI.shell(selected.id);return '<div class="crumb">Applications / '+esc(p.name)+' / '+esc(selected.label)+'</div><section class="hero plan-hero"><span class="eyebrow">PROJECT / '+esc(selected.label)+'</span><h1>'+esc(s==="overview"?p.name:selected.label)+'</h1><p>'+esc(s==="overview"?p.description:p.name+" · Approved planning knowledge")+'</p><div class="tags">'+tag(p.linksError?"Onboarding unknown":p.links?"Onboarded":"Planned")+tag("Execution disabled")+tag("Source snapshot not verified")+'</div><div class="heroactions"><a href="'+route(p,"product")+'">Product & features ↗</a><a class="secondary" href="'+route(p,"architecture")+'">System architecture ↗</a></div></section><div class="notice">Read-only projection from approved requirements. Jira snapshots are shown only in Management; no live status or implementation is inferred.</div>'+content(p,selected.id)}
 return {sections,render,metrics,graph,design};
})();
if(typeof module!=="undefined")module.exports=AtlasPlanned;
