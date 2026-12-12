"use strict";
const {execFileSync}=require("node:child_process"),{validate,relative}=require("../docs/jira-sync.js"),{parseApprovedBytes}=require("./requirement-v2.cjs");
const git=args=>execFileSync("git",args,{maxBuffer:32*1024*1024});
const root="docs/jira-sync/";
const candidate=p=>p.startsWith(root)&&p!==root+"README.md";
const read=(ref,p)=>git(["show",ref+":"+p]);
function run(){
 const paths=git(["ls-tree","-r","--name-only","-z","HEAD"]).toString("utf8").split("\0").filter(Boolean),set=new Set(paths);
 const all=new Map();
 for(const p of paths.filter(candidate)){
  const b=read("HEAD",p);if(b.length>65536)throw Error("Snapshot too large");const v=JSON.parse(b.toString("utf8"));
  const suffix=p.slice(root.length),options=["requirements/approved/","requirements/greenfield/"].map(x=>x+suffix).filter(x=>set.has(x));
  if(options.length!==1)throw Error("Missing or ambiguous approved requirement");
  const r=parseApprovedBytes(read("HEAD",options[0]));if(r.projectId!==v.projectId||p!=="docs/"+relative(r.projectId,r))throw Error("Incorrect projection path");validate(v,r.projectId,r);all.set(p,v);
 }
 const base=process.env.INBOX_BASE_SHA,pr=process.env.INBOX_PUBLICATION_PR==="true";
 if(pr&&(!base||!(/^[a-f0-9]{40}$/.test(base))))throw Error("Missing PR base");
 if(base&&!/^0{40}$/.test(base)){
  if(!/^[a-f0-9]{40}$/.test(base))throw Error("Invalid base");
  const a=git(["diff","--name-status","--no-renames","-z",base,"HEAD"]).toString("utf8").split("\0").filter(Boolean);if(a.length%2)throw Error("Invalid diff");
  const changes=[];for(let i=0;i<a.length;i+=2)changes.push({status:a[i],path:a[i+1]});const relevant=changes.filter(x=>candidate(x.path));
  if(pr&&relevant.length&&(relevant.length!==1||changes.length!==1))throw Error("Jira projection PR must be single-file");
  for(const c of relevant){if(c.status==="D")continue; // explicit removal supported for disclosure withdrawal
   if(!["A","M"].includes(c.status))throw Error("Invalid projection change");
   const v=all.get(c.path);if(c.status==="A"&&v.revision!==1)throw Error("Initial revision must be 1");
   if(c.status==="M"){const old=JSON.parse(read(base,c.path).toString("utf8"));if((pr?v.revision!==old.revision+1:v.revision<=old.revision)||v.observedAt<old.observedAt)throw Error("Invalid projection revision");}
  }
 }
 console.log("PASS: "+all.size+" Jira projections match immutable approved tasks and dependency direction. No live Jira verification by CI.");
}
if(require.main===module){try{run()}catch(e){console.error(e.message);process.exitCode=1}}
