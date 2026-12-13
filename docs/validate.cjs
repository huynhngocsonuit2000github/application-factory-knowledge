const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const m = JSON.parse(fs.readFileSync(path.join(__dirname, "knowledge.json"), "utf8"));
assert.equal(m.schemaVersion, 1);
assert.equal(m.publication, "public-reviewed-projection");
const ids = new Set();
for (const d of m.diagrams) {
  assert(!ids.has(d.id));
  ids.add(d.id);
  assert(d.width > 0 && d.height > 0);
  const ns = new Set();
  for (const n of d.nodes) {
    assert(!ns.has(n.id));
    ns.add(n.id);
    assert(n.x >= 0 && n.y >= 0 && n.x + 220 <= d.width && n.y + 62 <= d.height);
    assert(["experience", "knowledge", "service", "delivery"].includes(n.kind));
  }
  for (const e of d.edges) assert(ns.has(e.from) && ns.has(e.to));
}
const ps = new Set();
for (const p of m.projects) {
  assert(!ps.has(p.id));
  ps.add(p.id);
  assert(p.diagramIds.length > 0);
  for (const id of p.diagramIds) assert(ids.has(id));
}
assert.equal(new Set(m.sections.map(s => s.id)).size, m.sections.length);
console.log("PASS: public preview graph references, node bounds, project IDs and navigation.");
assert.equal(m.history[0].revision, m.revision);
const registry = JSON.parse(fs.readFileSync(path.join(__dirname, "../PROJECTS.json"), "utf8"));
assert.equal(registry.executionEnabled, false);
for (const p of m.projects) {
  assert(/^[a-f0-9]{40}$/.test(p.source.commit));
  assert(registry.projects.some(x => x.id === p.projectId && x.sourceCommit === p.source.commit && x.executionEnabled === false));
  for (const id of ["journeys", "interfaces", "data", "quality"]) {
    assert(p.details[id].length > 0);
    for (const d of p.details[id]) {
      assert(d.items.length > 0);
      for (const r of d.refs || []) assert(r.url.startsWith("https://github.com/"));
    }
  }
}
console.log("PASS: public projection, source pins, detail coverage and execution disabled.");
for (const p of m.projects) {
  const modIds = new Set(p.moduleRecords.map(x => x.id));
  assert.equal(modIds.size, p.moduleRecords.length);
  assert.equal(new Set(p.featureRecords.map(x => x.id)).size, p.featureRecords.length);
  assert(p.moduleRecords.every(x => x.dependsOn.every(id => modIds.has(id))));
  assert(p.featureRecords.every(x => x.moduleIds.every(id => modIds.has(id))));
  const idx = JSON.parse(fs.readFileSync(path.join(__dirname, "..", p.contextPath), "utf8"));
  assert.equal(idx.revision, m.revision);
  assert.equal(idx.source.commit, p.source.commit);
  assert.equal(idx.executionEnabled, false);
  assert(idx.topics.some(t => t.id === "production"), "Missing production topic in " + p.contextPath);
  const prod = JSON.parse(fs.readFileSync(path.join(__dirname, "..", `knowledge/projects/${p.projectId}/production.json`), "utf8"));
  assert.equal(prod.schemaVersion, 1);
  assert.equal(prod.projectId, p.projectId);
  assert.equal(prod.revision, m.revision);
  assert.equal(prod.observedRuntimeHealth.isLiveCheck, false);
  const ops = JSON.parse(fs.readFileSync(path.join(__dirname, "..", `knowledge/projects/${p.projectId}/operations.json`), "utf8"));
  assert(ops.production && ops.production.productionPack === `knowledge/projects/${p.projectId}/production.json`);
  if (p.production && p.production.snapshotPath) {
    const latest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", p.production.snapshotPath), "utf8"));
    assert.equal(latest.projectId, p.projectId);
  }
}
console.log("PASS: stable IDs, module/feature references, production packs and context indexes.");
require("./requirements.test.cjs");
