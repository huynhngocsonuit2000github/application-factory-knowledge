"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{matrix,verify,hash,crc32,validatePlan}=require("../scripts/visual-qa.cjs");
const specBytes=fs.readFileSync(path.join(__dirname,"../knowledge/design-targets/social-media-v2/spec.json")),referenceBytes=fs.readFileSync(path.join(__dirname,"../knowledge/design-targets/social-media-v2/reference.html")),spec=JSON.parse(specBytes),dir=fs.mkdtempSync(path.join(os.tmpdir(),"visual-qa-"));
try{
 const context={headSha:"a".repeat(40),baseSha:"b".repeat(40),payloadHash:"c".repeat(64),specSha256:hash(specBytes),referenceSha256:hash(referenceBytes),requirementId:"REQ-test",taskId:"TASK-001",captureRunId:"run-1",reviewerId:"qa-1",workerId:"worker-1",independentReview:true};
 const cases=matrix(spec);assert.equal(cases.length,54);
 const sp="knowledge/design-targets/social-media-v2/spec.json",rp="knowledge/design-targets/social-media-v2/reference.html",marker="VISUAL_QA_REQUIRED spec="+sp+" sha256="+hash(specBytes)+" reference="+rp+" sha256="+hash(referenceBytes),draft={tasks:[{id:"TASK-001",technicalRequirements:[marker]}]},read=p=>p===sp?specBytes:referenceBytes;
 assert.equal(validatePlan(draft,read)[0].caseCount,54);assert.throws(()=>validatePlan(draft,()=>Buffer.from("tampered")),/hash mismatch/);assert.throws(()=>validatePlan({tasks:[{technicalRequirements:["VISUAL_QA_REQUIRED bad"]}]},read),/Invalid visual/);assert.deepEqual(validatePlan({tasks:[{technicalRequirements:["ordinary task"]}]},read),[]);

 // Valid generated PNG fixtures, not screenshots or production QA evidence.
 const zlib=require("node:zlib"),chunk=(type,data)=>{const t=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([len,t,data,crc])};
 let serial=0;
 const file=(name,w,h)=>{const hdr=Buffer.alloc(13);hdr.writeUInt32BE(w,0);hdr.writeUInt32BE(h,4);hdr[8]=8;hdr[9]=2;const pixels=Buffer.alloc((w*3+1)*h);pixels[1]=++serial;const b=Buffer.concat([Buffer.from("89504e470d0a1a0a","hex"),chunk("IHDR",hdr),chunk("IDAT",zlib.deflateSync(pixels)),chunk("IEND",Buffer.alloc(0))]);fs.writeFileSync(path.join(dir,name),b);return {path:name,sha256:hash(b)}};
 const receipt={...context,schemaVersion:"1.0",verdict:"PASS",issues:[],captures:cases.map((e,i)=>({...e,actual:file("a"+i+".png",e.width,e.height),...(e.reference?{reference:file("r"+i+".png",e.width,e.height),geometry:spec.regions.map(region=>({region,actual:{x:0,y:0,width:100,height:100},target:{x:0,y:0,width:100,height:100}}))}:{}),verdict:"PASS",issues:[],checks:Object.fromEntries(spec.checks.map(k=>[k,true]))}))};
 const go=(r=receipt,c=context,reference=referenceBytes)=>verify({spec,specBytes,referenceBytes:reference,receipt:r,context:c,artifactDir:dir});
 assert.equal(go().captures,54);const change=(fn)=>{const r=structuredClone(receipt);fn(r);return r};
 for(const [fn,match] of [[r=>r.captures.pop(),/Incomplete/],[r=>r.headSha="d".repeat(40),/mismatched/],[r=>r.captures[0].checks.layout=false,/Review failed/],[r=>r.captures[0].geometry[0].actual.width=109,/Geometry/],[r=>r.captures[1].actual=r.captures[0].actual,/Reused/],[r=>r.captures[0].actual.sha256="0".repeat(64),/hash mismatch/],[r=>r.captures[0].actual.path="../outside.png",/Invalid screenshot/],[r=>r.issues=["bad UI"],/Unresolved/],[r=>r.captures[0].verdict="NEED_FIX",/Review failed/]])assert.throws(()=>go(change(fn)),match);
 assert.throws(()=>go(receipt,{...context,reviewerId:context.workerId}),/Independent/);
 assert.throws(()=>go(receipt,context,Buffer.from("different")),/target changed/);
 console.log("PASS: 54-case matrix, head/hash/reference binding, missing/failing/mismatched evidence, geometry, independent reviewer, screenshot integrity");
}finally{fs.rmSync(dir,{recursive:true,force:true})}
