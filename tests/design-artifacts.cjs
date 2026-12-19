"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),{execFileSync}=require("node:child_process"),{hash}=require("../scripts/visual-qa.cjs"),{validateManifest,validateDesignPlan,checkAppendOnly}=require("../scripts/design-artifacts.cjs");
const root=path.resolve(__dirname,".."),manifestPath="knowledge/design-artifacts/social-media/v2-reference-demo/manifest.json",read=p=>fs.readFileSync(path.join(root,p)),original=read(manifestPath),m=JSON.parse(original),manifestHash=hash(original);
const t=m.visualTarget,visual="VISUAL_QA_REQUIRED spec="+t.specPath+" sha256="+t.specSha256+" reference="+t.referencePath+" sha256="+t.referenceSha256,marker="DESIGN_ARTIFACTS_REQUIRED manifest="+manifestPath+" sha256="+manifestHash+" screens=feed,friends";
const draft={projectId:"social-media",knowledgeCommit:"a".repeat(40),tasks:[{id:"TASK-001",technicalRequirements:[visual,marker]}]};
assert.equal(validateManifest(manifestPath,read,manifestHash).assets.length,5);
const result=validateDesignPlan(draft,read);assert.equal(result[0].assets.length,2);assert.equal(result[0].knowledgeCommit,draft.knowledgeCommit);assert.equal(result[0].manifestSha256,manifestHash);
assert.throws(()=>validateDesignPlan({...draft,projectId:"different"},read),/Wrong project/);
assert.throws(()=>validateDesignPlan({...draft,tasks:[{technicalRequirements:[visual]}]},read),/require DESIGN_ARTIFACTS_REQUIRED/);
assert.deepEqual(validateDesignPlan({...draft,tasks:[{technicalRequirements:[visual]}]},read,false),[]);
assert.deepEqual(validateDesignPlan({tasks:[{technicalRequirements:["non-UI"]}]},read),[]);
assert.throws(()=>validateDesignPlan({...draft,tasks:[{technicalRequirements:[marker]}]},read),/exactly one visual/);
assert.throws(()=>validateDesignPlan({...draft,tasks:[{technicalRequirements:[visual,marker,marker]}]},read),/exactly one visual/);
assert.throws(()=>validateDesignPlan({...draft,tasks:[{technicalRequirements:[visual,marker.replace("feed,friends","feed,unknown")]}]},read),/screen mapping/);
assert.throws(()=>validateManifest(manifestPath,read,"0".repeat(64)),/SHA-256 mismatch/);
const change=(fn)=>{const x=structuredClone(m);fn(x);return p=>p===manifestPath?Buffer.from(JSON.stringify(x)):read(p)};
assert.throws(()=>validateManifest(manifestPath,change(x=>x.assets.pop())),/Missing approved target/);
assert.throws(()=>validateManifest(manifestPath,change(x=>x.assets[0].path="../secret.png")),/Invalid design image metadata/);
assert.throws(()=>validateManifest(manifestPath,change(x=>x.assets[0].sha256="0".repeat(64))),/SHA-256 mismatch/);
assert.throws(()=>validateManifest(manifestPath,change(x=>x.assets[0].width=1)),/viewport/);
assert.throws(()=>validateManifest(manifestPath,change(x=>x.assets.push(x.assets[0]))),/Duplicate/);
assert.throws(()=>validateManifest(manifestPath,p=>p.endsWith(".png")?Buffer.from("not an image"):read(p)),/SHA-256 mismatch/);
assert.throws(()=>validateManifest(manifestPath,p=>p.endsWith(".png")?null:read(p)),/file bytes required/);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"design-bundle-")),cwd=process.cwd();
const cmd=(...a)=>execFileSync("git",a,{cwd:dir,stdio:["ignore","pipe","pipe"]}).toString().trim();
try{
 cmd("init","-q");cmd("config","user.name","Test");cmd("config","user.email","test@example.invalid");for(const p of [t.specPath,t.referencePath]){fs.mkdirSync(path.dirname(path.join(dir,p)),{recursive:true});fs.writeFileSync(path.join(dir,p),read(p))}
 cmd("add",".");cmd("commit","-qm","base");const base=cmd("rev-parse","HEAD");
 for(const p of [manifestPath,...m.assets.map(a=>path.posix.dirname(manifestPath)+"/"+a.path)]){fs.mkdirSync(path.dirname(path.join(dir,p)),{recursive:true});fs.writeFileSync(path.join(dir,p),read(p))}
 cmd("add",".");cmd("commit","-qm","bundle");const first=cmd("rev-parse","HEAD");process.chdir(dir);assert.equal(checkAppendOnly(base),1);assert.equal(checkAppendOnly(first),0);
 const extra=path.join(dir,path.dirname(manifestPath),"images/extra.png");fs.writeFileSync(extra,read(path.posix.dirname(manifestPath)+"/"+m.assets[0].path));cmd("add",".");cmd("commit","-qm","append");assert.throws(()=>checkAppendOnly(first),/immutable/);
 cmd("reset","--hard",first);fs.appendFileSync(path.join(dir,manifestPath)," ");cmd("add",".");cmd("commit","-qm","edit");assert.throws(()=>checkAppendOnly(first),/append-only/);
}finally{process.chdir(cwd);fs.rmSync(dir,{recursive:true,force:true})}
console.log("PASS: actual 5 PNG targets, task screen/hash binding, legacy/non-UI, missing/tampered/mismatched/unsafe/duplicate assets, append-only real Git bundle");
