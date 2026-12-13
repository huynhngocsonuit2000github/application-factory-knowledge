"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),g=require("./greenfield.js"),ui=require("./planned.js");
const root=path.join(__dirname,".."),commit="a".repeat(40);
function read(p){const body=fs.readFileSync(path.join(root,p),"utf8");return g.summarize(JSON.parse(body),g.rows([{path:p,type:"blob",size:Buffer.byteLength(body)}])[0],commit)}
const todo=read("requirements/greenfield/todo-app/REQ-5fdb4ab2-fc22-4181-aa15-013a3595fd23/v0001.json"),expense=read("requirements/greenfield/personal-expense-tracker/REQ-2e6527c7-d070-4312-957c-92e150e61439/v0001.json");
const projects=g.group([todo,expense]);assert.equal(projects.length,2);assert.equal(ui.sections.length,13);
const p=projects.find(x=>x.projectId==="todo-app");
assert.deepEqual(ui.metrics(p),{tickets:20,edges:36,waves:8,modules:20,features:8});
for(const project of projects){for(const section of ui.sections){const html=ui.render(project,section.id);if(section.group!=="Management")assert(html.includes("Execution disabled"));assert(html.includes(project.name));assert(html.length>100)}}
const graph=ui.graph(todo,0);assert.equal((graph.match(/class="plan-edge"/g)||[]).length,36);assert.equal((graph.match(/class="plan-node"/g)||[]).length,20);
const req=ui.render(p,"requirements");assert(req.includes("data-management-page"));assert(!req.includes("TASK-"));assert(!req.includes("Acceptance criteria"));
assert(ui.render(p,"engineering").includes("Persistence"));assert(ui.render(p,"data").includes("SQLite"));assert(ui.render(p,"product").includes("FR-08"));assert(ui.render(p,"history").includes("Approval History"));
for(const project of projects){for(const section of ui.sections.filter(s=>s.group!=="Management")){const doc=ui.render(project,section.id);assert(!/TASK-\d{3,}/.test(doc),"Ticket leaked into "+section.id);assert(!doc.includes("Task dependency graph"));assert(!doc.includes("Assigned tasks"))}}
assert(!ui.sections.some(s=>s.id==="flows"));assert(ui.sections.some(s=>s.id==="upcoming"));assert(ui.render(p,"architecture").includes("ASP.NET Core Web API"));assert(ui.render(p,"architecture").includes("plan-system-node"));assert(ui.render(p,"journeys").includes("As a user"));assert(ui.render(p,"interfaces").includes("Contract behavior"));assert(ui.render(p,"data").includes("IsCompleted"));
assert(ui.render(p,"flows").includes("Status Overview"));assert(ui.render(p,"roadmap").includes("data-management-page"));const fallback={...todo,payloadHash:"0".repeat(64),technicalRequirements:["Angular frontend; ASP.NET Core and SQLite.","TASK-123 owns the API.","Workers must wait for Jira."]};assert(!JSON.stringify(ui.design(fallback)).includes("TASK-123"));assert(ui.design(fallback).features.length===8);assert(ui.design(fallback).layers.length===3);
const hostile={...p,name:'<script>alert(1)</script>',description:'<img onerror=alert(1)>'};const html=ui.render(hostile,"overview");assert(!html.includes("<script>"));assert(!html.includes("<img onerror"));assert(html.includes("&lt;script&gt;"));
const app=fs.readFileSync(path.join(__dirname,"app.js"),"utf8");assert(app.includes("AtlasPlanned.sections"));assert(app.includes("AtlasPlanned.render(p,section.id)"));
console.log("PASS: 13 planned pages, compact management navigation, preserved Todo task graph evidence, escaped content and source evidence.");

assert(ui.render({...p,linksError:true},"overview").includes("Onboarding unknown"));
assert(ui.render({...p,links:{status:"onboarded"}},"overview").includes("Onboarded"));
