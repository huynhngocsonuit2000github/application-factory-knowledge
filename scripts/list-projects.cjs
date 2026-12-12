"use strict";
const {execFileSync}=require("node:child_process");
const greenfield=require("../docs/greenfield.js");
const links=require("../docs/project-links.js");

function inventory(registry,model,records,metadata,commit){
 const byId=new Map(), names=new Map();
 for(const p of model.projects){if(names.has(p.projectId))throw Error("Duplicate projection ID "+p.projectId);names.set(p.projectId,p.name)}
 for(const p of registry.projects){
  if(byId.has(p.id)||!names.has(p.id))throw Error("Registry/projection mismatch "+p.id);
  byId.set(p.id,{projectId:p.id,name:names.get(p.id),status:"Registered",executionEnabled:false,evidence:["PROJECTS.json","docs/knowledge.json"]});
 }
 if(byId.size!==names.size)throw Error("Registry/projection mismatch");
 for(const p of greenfield.group(records)){
  if(byId.has(p.projectId))continue;
  let status="Planned",evidence=p.latest.map(r=>r.url),metadataError;
  try{const v=metadata(p.projectId);if(v!==null){links.validate(v,p.projectId);status="Onboarded";evidence.push("docs/project-links/"+p.projectId+".json")}}
  catch(e){status="Unknown";metadataError=e.message}
  byId.set(p.projectId,{projectId:p.projectId,name:p.name,status,executionEnabled:false,evidence,...(metadataError?{metadataError}:{})});
 }
 const projects=[...byId.values()].sort((a,b)=>a.name.localeCompare(b.name));
 const counts={Registered:0,Planned:0,Onboarded:0,Unknown:0};
 for(const p of projects)counts[p.status]++;
 return {commit,total:projects.length,counts,projects};
}
function discover(ref="main"){
 const git=(...args)=>execFileSync("git",args,{encoding:"utf8",maxBuffer:32*1024*1024}).trim();
 const commit=git("rev-parse","--verify",ref+"^{commit}");
 if(!/^[a-f0-9]{40}$/.test(commit))throw Error("Invalid commit");
 const paths=git("ls-tree","-r","--name-only",commit).split("\n"), known=new Set(paths);
 const read=path=>JSON.parse(git("show",commit+":"+path));
 const entries=greenfield.rows(paths.filter(path=>path.startsWith("requirements/greenfield/")).map(path=>({path,type:"blob"})));
 const records=entries.map(e=>{const body=git("show",commit+":"+e.path);if(Buffer.byteLength(body)>2097152)throw Error("Intake exceeds size limit");return greenfield.summarize(JSON.parse(body),e,commit)});
 return inventory(read("PROJECTS.json"),read("docs/knowledge.json"),records,id=>{const path="docs/project-links/"+id+".json";return known.has(path)?read(path):null},commit);
}
module.exports={inventory,discover};
if(require.main===module){try{console.log(JSON.stringify(discover(process.argv[2]||"main"),null,2))}catch(e){console.error("Incomplete project discovery: "+e.message);process.exitCode=1}}
