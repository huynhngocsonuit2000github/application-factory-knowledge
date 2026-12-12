"use strict";
// Presentation only. All project-specific facts originate in approved intake records.
const AtlasPlanned=(()=>{
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const sections=[
 ["overview","Overview","Workspace"],["workspace","AI Owner Workspace","Workspace"],
 ["product","Product & Features","Product"],["journeys","User Journeys & Rules","Product"],
 ["architecture","Architecture Explorer","Technical"],["flows","Dependency Diagram","Technical"],
 ["engineering","Module Reference","Technical"],["interfaces","API & Integrations","Technical"],
 ["data","Database & State","Technical"],["quality","Quality & Tests","Technical"],
 ["roadmap","Development Roadmap","Management"],["requirements","Approved Requirements","Management"],["history","Version History","Management"]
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
 function moduleCards(r){return '<div class="record-grid">'+r.modules.map(m=>'<article class="record-card"><div class="record-top"><code>'+esc(m)+'</code>'+tag("Planned")+'</div><h3>Assigned tasks</h3>'+r.tasks.filter(t=>t.moduleIds.includes(m)).map(t=>'<p><code>'+esc(t.id)+'</code> · '+esc(t.title)+'</p>').join("")+'</article>').join("")+'</div>'}
 function evidenceTopic(r,pattern,label){const root=r.technicalRequirements.filter(x=>pattern.test(x)),tasks=r.tasks.filter(t=>pattern.test([t.title,t.description,...t.moduleIds,...t.technicalRequirements].join(" ")));return panel(label,root.length?list(root):empty("No explicit detail in the root technical requirements."))+(tasks.length?'<h3>Related planned tasks</h3>'+tasks.map(task).join(""):empty("No matching task evidence. Discuss further design if needed."))}
 function recordHeader(r,i){return h("intake-"+i,r.title)+'<div class="plan-record-meta">'+tag("Approved planning")+tag("v"+r.version)+'<code>'+esc(r.id)+'</code> '+link(r)+'</div>'}
 function overview(p){const m=metrics(p);return stats([[m.tickets,"Planned tickets"],[m.edges,"Dependency edges"],[m.waves,"Max waves per requirement"],[m.modules,"Proposed modules"],[p.latest.length,"Active requirements"],[m.features,"Functional requirement entries"]])+h("lifecycle","Project lifecycle")+'<div class="plan-lifecycle">'+[["Product & technical planning","Published"],["Requirement publication","Published"],["Source onboarding","Not verified"],["Jira provisioning","Not tracked"],["AI development","Not tracked"],["Knowledge synchronization","Not tracked"]].map(([s,v],i)=>'<div class="plan-stage"><span class="plan-stage-dot '+(i<2?"complete":"")+'">'+(i<2?"✓":"○")+'</span><strong>'+s+'</strong>'+tag(v)+'</div>').join("")+'</div>'+h("explore","Explore project knowledge")+'<div class="grid">'+sections.filter(s=>s.id!=="overview").map(s=>'<a class="tile" href="'+route(p,s.id)+'"><span class="eyebrow">'+esc(s.group)+'</span><h3>'+esc(s.label)+'</h3><p>View approved planning evidence ↗</p></a>').join("")+'</div>'+h("baseline","Approved technical baseline")+p.latest.map((r,i)=>recordHeader(r,i)+panel("Technical requirements",list(r.technicalRequirements))).join("")}
 function content(p,s){
  if(s==="overview")return overview(p);
  if(s==="workspace")return h("discuss","Discuss or refine this project")+'<div class="record-grid">'+[["ask","Ask about the approved plan"],["product","Discuss product scope"],["technical","Review proposed architecture"],["change","Plan a new change"]].map(([mode,title])=>'<article class="record-card"><h3>'+title+'</h3><p>Copy a prompt with the current approved requirement links. No automatic publication.</p><button class="primary" data-mode="'+mode+'">Copy AI prompt ↗</button></article>').join("")+'</div>';
  if(s==="history")return h("versions","Published requirement history")+'<div class="timeline">'+p.records.map(r=>'<div class="milestone">'+tag("v"+r.version)+'<h3>'+esc(r.title)+'</h3><p>'+esc(r.approvedAt)+' · '+r.tasks.length+' planned tickets</p><code>'+esc(r.id)+'</code><p>'+link(r)+'</p></div>').join("")+'</div>';
  return (s==="requirements"?p.records:p.latest).map((r,i)=>{
   let body="";
   switch(s){
    case "product":body=panel("Objective",'<p>'+esc(r.objective)+'</p>')+panel("Scope",list(r.scope))+h("features-"+i,"Functional requirements")+'<div class="record-grid">'+r.functionalRequirements.map((f,j)=>'<article class="record-card">'+tag("FR entry "+(j+1))+'<p>'+esc(f)+'</p></article>').join("")+'</div>'+panel("Out of scope",list(r.outOfScope));break;
    case "journeys":body=panel("Approved user-facing capabilities",list(r.functionalRequirements))+panel("Business acceptance rules",list(r.acceptanceCriteria))+panel("Journey detail",empty("Only approved capabilities and criteria are shown. A separate step-by-step journey specification is not recorded in this intake."));break;
    case "architecture":body=panel("Proposed technical design",list(r.technicalRequirements))+h("architecture-modules-"+i,"Module ownership")+moduleCards(r)+panel("Architecture evidence boundary",empty("This is a proposed design; source-level architecture and runtime integration are not verified."));break;
    case "flows":body=graph(r,i)+h("waves-"+i,"Dependency waves")+waves(r);break;
    case "engineering":body=moduleCards(r);break;
    case "interfaces":body=evidenceTopic(r,/\b(api|rest|endpoint|http|contract|integration|mock|interfaces?)\b/i,"API & integration evidence (matched from approved text)");break;
    case "data":body=evidenceTopic(r,/\b(sqlite|database|schema|entity|migration|persistence|storage|localstorage|state|data|ef core)\b/i,"Data & state evidence (matched from approved text)");break;
    case "quality":body=panel("Business acceptance criteria",list(r.acceptanceCriteria))+panel("Testing requirements",list(r.testingRequirements))+r.tasks.map(t=>panel(t.id+" · "+t.title,list(t.tests))).join("");break;
    case "roadmap":body=waves(r)+panel("Planning boundary",empty("Waves are dependency levels, not deadlines, actual execution progress or worker assignments."));break;
    case "requirements":body=panel("Scope & functional requirements",list(r.scope)+list(r.functionalRequirements))+panel("Out of scope",list(r.outOfScope))+panel("Technical requirements",list(r.technicalRequirements))+panel("Acceptance & tests",list(r.acceptanceCriteria)+list(r.testingRequirements))+graph(r,i)+h("tickets-"+i,"Ticket details")+r.tasks.map(task).join("");break;
   }return recordHeader(r,i)+body;
  }).join("");
 }
 function render(p,s){const selected=sections.find(x=>x.id===s)||sections[0];return '<div class="crumb">Applications / '+esc(p.name)+' / '+esc(selected.label)+'</div><section class="hero plan-hero"><span class="eyebrow">GREENFIELD / '+esc(selected.label)+'</span><h1>'+esc(s==="overview"?p.name:selected.label)+'</h1><p>'+esc(s==="overview"?p.description:p.name+" · Approved planning knowledge")+'</p><div class="tags">'+tag("Planned")+tag("Execution disabled")+tag("Source not verified")+'</div><div class="heroactions"><a href="'+route(p,"requirements")+'">Approved requirements ↗</a><a class="secondary" href="'+route(p,"flows")+'">Dependency graph ↗</a></div></section><div class="notice">Read-only projection from approved Greenfield Intake. No implemented features, live Jira status or Worker progress is inferred.</div>'+content(p,selected.id)}
 return {sections,render,metrics,graph};
})();
if(typeof module!=="undefined")module.exports=AtlasPlanned;
