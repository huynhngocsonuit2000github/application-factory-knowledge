"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),v=require("./greenfield.js");
const p="requirements/greenfield/personal-expense-tracker/REQ-2e6527c7-d070-4312-957c-92e150e61439/v0001.json",body=fs.readFileSync(path.join(__dirname,"..",p),"utf8"),fixture=JSON.parse(body),commit="a".repeat(40),treeSha="b".repeat(40),entry={path:p,type:"blob",size:Buffer.byteLength(body)};
const res=x=>({ok:true,json:async()=>x,text:async()=>x});
async function run(){
 const mock=async(url,opts)=>{assert.equal(opts.credentials,"omit");if(url.endsWith("/commits/main"))return res({sha:commit,commit:{tree:{sha:treeSha}}});if(url.includes("/git/trees/"))return res({tree:[entry,{type:"blob",path:"requirements/greenfield/README.md"},{type:"blob",path:"requirements/drafts/other.json"}]});assert(url.endsWith("/"+commit+"/"+p));return res(body)};
 const result=await v.load(mock),project=result.projects[0],r=project.latest[0];
 assert.equal(project.id,"planned-personal-expense-tracker");assert.equal(project.name,"Personal Expense Tracker");assert.equal(r.tasks.length,13);assert.equal(r.waves.length,6);assert.equal(r.modules.length,20);assert(r.url.includes(commit));assert.equal(v.group([r,{...r,version:2}])[0].latest[0].version,2);
 const [e]=v.rows([entry]);assert.throws(()=>v.summarize({...fixture,executionEligible:true},e,commit));assert.throws(()=>v.summarize({...fixture,status:"draft"},e,commit));assert.throws(()=>v.summarize({...fixture,sourceCommit:commit},e,commit));assert.throws(()=>v.summarize({...fixture,tasks:fixture.tasks.map((t,i)=>i===0?{...t,dependsOn:[t.id]}:t)},e,commit));await assert.rejects(v.load(async()=>({ok:false,status:403})),/403/);
 const app=fs.readFileSync(path.join(__dirname,"app.js"),"utf8");assert(app.includes("AtlasGreenfield.load()"));assert(app.includes("plannedPage(project)"));assert(app.includes("AtlasProjectLinks.selector(model.projects,plannedProjects)"));assert(fs.readFileSync(path.join(__dirname,"index.html"),"utf8").includes('src="greenfield.js?'));
 console.log("PASS: published greenfield discovery, project grouping, 13 tickets, six DAG waves, versions, read-only boundary and failure handling");
}
run().catch(e=>{console.error(e);process.exitCode=1});
