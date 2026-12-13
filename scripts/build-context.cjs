"use strict";
const fs = require("node:fs");
const path = require("node:path");

function buildProductionPack(p, revision) {
  const prefix = `knowledge/projects/${p.projectId}/`;
  const source = p.source || {};
  const sourceCommit = source.commit || "";
  const prod = p.production || null;
  if (!prod) {
    return {
      schemaVersion: 1,
      projectId: p.projectId,
      revision,
      visibility: "public",
      sourceCommit,
      latestMergedSource: source,
      deployedVersion: null,
      sourceCommitMatchesDeployed: false,
      includesLatestMergedSource: false,
      lastDeploymentOutcome: {
        status: "Not Deployed",
        mode: null,
        environment: null,
        version: null,
        deployedCommitSha: null,
        timestamp: null,
        architecture: null,
        infrastructure: null,
        applicationUrl: null,
        recordPath: null
      },
      observedRuntimeHealth: {
        status: "Not Deployed",
        lastObservedAt: null,
        isLiveCheck: false,
        summary: "No deployment verification has been recorded in public knowledge.",
        services: []
      },
      implementedTickets: { count: 0, tickets: [] },
      deployedTickets: { count: 0, tickets: [] },
      implementedPendingDeployTickets: [],
      environments: {},
      recentRecords: [],
      snapshotPath: null,
      productionPack: `${prefix}production.json`
    };
  }

  const deployedSha = prod.deployedVersion?.deployedCommitSha || null;
  const deployedTickets = prod.features?.deployedTickets || [];
  const pendingTickets = prod.features?.implementedPendingDeployTickets || [];
  const implementedTickets = prod.features?.implementedTickets || [...new Set([...deployedTickets, ...pendingTickets])];
  const obs = prod.observedRuntimeHealth || {};
  return {
    schemaVersion: 1,
    projectId: p.projectId,
    revision,
    visibility: "public",
    sourceCommit,
    updatedAt: prod.updatedAt || null,
    latestMergedSource: source,
    deployedVersion: prod.deployedVersion || null,
    sourceCommitMatchesDeployed: Boolean(deployedSha && sourceCommit && deployedSha.toLowerCase() === sourceCommit.toLowerCase()),
    includesLatestMergedSource: Boolean(prod.deployedVersion?.includesLatestMergedSource ?? (deployedSha && sourceCommit && deployedSha.toLowerCase() === sourceCommit.toLowerCase())),
    lastDeploymentOutcome: prod.lastDeploymentOutcome || { status: "Not Deployed" },
    observedRuntimeHealth: {
      status: obs.status || "Unknown",
      lastObservedAt: obs.lastObservedAt || null,
      isLiveCheck: false,
      summary: obs.summary || "Historical verification snapshot; static public knowledge does not poll live runtime health continuously.",
      services: Array.isArray(obs.services) ? obs.services : []
    },
    implementedTickets: {
      count: implementedTickets.length,
      tickets: implementedTickets
    },
    deployedTickets: {
      count: deployedTickets.length,
      tickets: deployedTickets
    },
    implementedPendingDeployTickets: pendingTickets,
    environments: prod.environments || {},
    recentRecords: prod.recentRecords || [],
    snapshotPath: prod.snapshotPath || null,
    productionPack: `${prefix}production.json`
  };
}

function buildProductionSummary(p) {
  const prefix = `knowledge/projects/${p.projectId}/`;
  const pack = buildProductionPack(p, 1);
  return {
    status: pack.lastDeploymentOutcome?.status || "Not Deployed",
    environment: pack.deployedVersion?.environment || pack.lastDeploymentOutcome?.environment || null,
    mode: pack.deployedVersion?.mode || pack.lastDeploymentOutcome?.mode || null,
    version: pack.deployedVersion?.version || null,
    deployedCommitSha: pack.deployedVersion?.deployedCommitSha || null,
    latestMergedCommit: p.source?.commit || null,
    sourceCommitMatchesDeployed: pack.sourceCommitMatchesDeployed,
    includesLatestMergedSource: pack.includesLatestMergedSource,
    lastDeploymentAt: pack.lastDeploymentOutcome?.timestamp || null,
    lastObservedRuntimeHealth: pack.observedRuntimeHealth?.status || "Not Deployed",
    lastObservedAt: pack.observedRuntimeHealth?.lastObservedAt || null,
    isLiveCheck: false,
    deployedFeaturesCount: pack.deployedTickets.count,
    implementedPendingDeployCount: pack.implementedPendingDeployTickets.length,
    applicationUrl: pack.deployedVersion?.applicationUrl ?? null,
    snapshotPath: pack.snapshotPath,
    productionPack: `${prefix}production.json`
  };
}

function generate(m, reg) {
  const files = {};
  const put = (p, x) => { files[p] = JSON.stringify(x, null, 2) + "\n"; };
  for (const p of m.projects) {
    const prefix = "knowledge/projects/" + p.projectId + "/";
    const productionPack = buildProductionPack(p, m.revision);
    const productionSummary = buildProductionSummary(p);
    const topics = {
      product: { features: p.featureRecords, journeys: p.details.journeys },
      technical: { modules: p.moduleRecords, interfaces: p.details.interfaces, data: p.details.data },
      operations: { quality: p.details.quality, roadmap: p.roadmap, decisions: p.decisions, production: productionSummary },
      production: productionPack,
      visuals: { diagrams: p.diagramIds.map(id => m.diagrams.find(d => d.id === id)) },
      questions: { questions: p.questions }
    };
    put(prefix + "INDEX.json", {
      schemaVersion: 1,
      projectId: p.projectId,
      routeId: p.id,
      revision: m.revision,
      visibility: "public",
      executionEnabled: false,
      source: p.source,
      productionSummary,
      topics: Object.keys(topics).map(id => ({ id, path: prefix + id + ".json" }))
    });
    for (const [id, v] of Object.entries(topics)) {
      if (id === "production") {
        put(prefix + id + ".json", v);
      } else {
        put(prefix + id + ".json", {
          schemaVersion: 1,
          projectId: p.projectId,
          revision: m.revision,
          visibility: "public",
          sourceCommit: p.source.commit,
          ...v
        });
      }
    }
    const row = reg.projects.find(x => x.id === p.projectId);
    if (!row) throw Error("Missing project " + p.projectId);
    row.knowledgeRevision = m.revision;
    row.sourceCommit = p.source.commit;
    row.contextIndex = prefix + "INDEX.json";
    if (p.production) {
      row.productionSummary = productionSummary;
    } else {
      delete row.productionSummary;
    }
  }
  put("PROJECTS.json", reg);
  return files;
}

const root = path.resolve(__dirname, "..");
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
const files = generate(read("docs/knowledge.json"), read("PROJECTS.json"));
const check = process.argv.includes("--check");
for (const [p, text] of Object.entries(files)) {
  const f = path.join(root, p);
  if (check) {
    if (fs.readFileSync(f, "utf8") !== text) throw Error("Stale context pack " + p);
  } else {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, text);
  }
}
console.log((check ? "PASS: verified " : "Generated ") + Object.keys(files).length + " context/registry files");
