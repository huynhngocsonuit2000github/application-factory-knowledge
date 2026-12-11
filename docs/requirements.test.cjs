"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const viewer=require("./requirements.js");
const fixturePath="requirements/approved/entertainment/REQ-8cc6f4a5-ab6e-430e-9535-22a4aef712fb/v0001.json";
const fixture=fs.readFileSync(path.join(__dirname,"..",fixturePath),"utf8");
const commit="a".repeat(40),treeSha="b".repeat(40),entry={path:fixturePath,type:"blob",size:Buffer.byteLength(fixture)};
const response=(x)=>({ok:true,json:async()=>x,text:async()=>x});
async function run(){
 const urls=[];const mock=async(url,options)=>{urls.push(url);assert.equal(options.credentials,"omit");if(url.endsWith("/commits/main"))return response({sha:commit,commit:{tree:{sha:treeSha}}});if(url.includes("/git/trees/"))return response({tree:[entry,{path:"requirements/drafts/example.json",type:"blob"}]});assert(url.endsWith("/"+commit+"/"+fixturePath));return response(fixture)};
 const a=await viewer.load("entertainment",mock);assert.equal(a.rows.length,1);assert.equal(a.rows[0].tasks.length,3);assert.deepEqual(a.rows[0].tasks[1].dependsOn,["TASK-001"]);assert(a.rows[0].url.includes(commit));assert.equal(urls.length,3);
 const empty=await viewer.load("application-factory",mock);assert.equal(empty.rows.length,0);
 await assert.rejects(viewer.load("entertainment",async()=>({ok:false,status:403})),/403/);
 await assert.rejects(viewer.load("entertainment",async url=>url.endsWith("/commits/main")?response({sha:commit,commit:{tree:{sha:treeSha}}}):response({truncated:true,tree:[]})),/incomplete/);
 assert.throws(()=>viewer.projectRows([{...entry,path:entry.path.replace("v0001","v0000")}],"entertainment"),/Unexpected/);
 const [row]=viewer.projectRows([entry],"entertainment");assert.throws(()=>viewer.summarize({...JSON.parse(fixture),status:"draft"},row,commit),/Unexpected/);
 assert(fs.readFileSync(path.join(__dirname,"index.html"),"utf8").includes('src="requirements.js?'));assert(fs.readFileSync(path.join(__dirname,"app.js"),"utf8").includes('case "requirements"'));
 console.log("PASS: Atlas approved inbox project filter, pinned links, feature dependencies, empty/error states and draft rejection.");
}
run().catch(e=>{console.error(e);process.exitCode=1});
