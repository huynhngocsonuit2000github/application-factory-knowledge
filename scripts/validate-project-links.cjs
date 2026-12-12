"use strict";
const fs=require("node:fs"),path=require("node:path"),{execFileSync}=require("node:child_process"),{validate}=require("../docs/project-links.js");
const root=path.join(__dirname,".."),dir="docs/project-links/";
const git=args=>execFileSync("git",args,{cwd:root,encoding:"utf8",maxBuffer:32*1024*1024});
function run(){
 const registered=JSON.parse(fs.readFileSync(path.join(root,"PROJECTS.json"),"utf8")).projects.map(p=>p.id);
 const known=new Set(registered);
 for(const p of git(["ls-tree","-r","--name-only","HEAD","--","requirements/greenfield/","requirements/approved/"]).split("\n")){const m=/^requirements\/(?:greenfield|approved)\/([a-z][a-z0-9-]*)\/REQ-[a-f0-9-]+\/v\d{4}\.json$/.exec(p);if(m)known.add(m[1])}
 let count=0;for(const name of fs.readdirSync(path.join(root,dir))){if(name==="README.md")continue;if(!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.json$/.test(name))throw Error("Invalid metadata filename");const id=name.slice(0,-5);if(!known.has(id))throw Error("Unknown project: "+id);const file=path.join(root,dir,name);if(!fs.lstatSync(file).isFile()||fs.statSync(file).size>16384)throw Error("Invalid metadata file");validate(JSON.parse(fs.readFileSync(file,"utf8")),id);count++}
 const base=process.env.INBOX_BASE_SHA,pr=process.env.INBOX_PUBLICATION_PR==="true";
 if(base&&!/^0{40}$/.test(base)){if(!/^[a-f0-9]{40}$/.test(base))throw Error("Invalid base SHA");const parts=git(["diff","--name-status","--no-renames","-z",base,"HEAD"]).split("\0").filter(Boolean);if(parts.length%2)throw Error("Invalid diff");const changes=[];for(let i=0;i<parts.length;i+=2)changes.push({status:parts[i],path:parts[i+1]});
 const relevant=changes.filter(x=>x.path.startsWith(dir)&&x.path!==dir+"README.md");
 if(pr&&relevant.length&&(relevant.length!==1||changes.length!==1))throw Error("Metadata PR must change exactly one project link file");
 for(const c of relevant){if(!["A","M"].includes(c.status))throw Error("Metadata cannot be deleted; redact links with null");const id=c.path.slice(dir.length,-5),v=validate(JSON.parse(git(["show","HEAD:"+c.path])),id);
 if(c.status==="A"&&v.revision!==1)throw Error("Initial revision must be 1");
 if(c.status==="M"){const old=validate(JSON.parse(git(["show",base+":"+c.path])),id);if(pr?v.revision!==old.revision+1:v.revision<=old.revision)throw Error("Invalid metadata revision increment");if(v.updatedAt<old.updatedAt)throw Error("Metadata timestamp regressed");if(JSON.stringify(v.source)===JSON.stringify(old.source)&&JSON.stringify(v.jira)===JSON.stringify(old.jira))throw Error("No-op metadata update");}}
 }
 console.log("PASS: "+count+" public project connection records; no execution authorization.");
}
if(require.main===module){try{run()}catch(e){console.error(e.message);process.exitCode=1}}
