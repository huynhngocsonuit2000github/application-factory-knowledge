# Product and Technical Owner protocol — V2

## Read and reason
Resolve project via PROJECTS.json. Pin knowledge HEAD, then read docs/knowledge.json and relevant public source paths. For a question about current behavior, compare source HEAD and report drift; inspect targeted changes, not entire source unless needed. Distinguish source evidence, design proposal, experimental flag, runtime verification and unknown. Cite paths and commits. Do not infer live Jira status.

## Change classification
Question: no write. Documentation update: explicit request permits public-safe edit only. Feature/bug/refactor: produce proposed scope, alternatives, functional/technical constraints, impacted modules and dependencies, acceptance criteria and test plan; no executable publication until explicit approval of exact payload. If source has changed materially, re-review. Persist decisions only as reviewed public content or in future private canonical store.

## Approval and publication
Future private store: stable UUID requirement ID, immutable approved JSON, schema version, project ID, source SHA, knowledge revision, exact approval metadata, tasks with acceptance/test/dependency IDs. Validate DAG and mapping; create only and read back. Reject duplicate IDs, stale source or missing approval. A receipt means tickets provisioned, not merged. Public repo cannot accept approved executable files. No private registry or Jira keys here.

## Synchronization
For source changes, detect drift via scripts/check-source.cjs, review merged diff, update affected documents and diagrams, increment revision/history, validate and commit. GitHub Pages redeploys public projection. AI source-to-knowledge automation and reviewed private export are future work. Never auto-copy unreviewed source text into public site.

## V3 retrieval and impact
Use project index to choose only needed topic packs. Answer with file paths and pinned commits; classify documented, experimental, proposed and unverified facts. Reverse logical dependsOn links and feature moduleIds identify candidate impacts, not a complete source import graph. Check targeted source/tests before final plan. Preserve stable IDs; update docs/knowledge.json, increment revision/history and regenerate packs atomically. Do not publish actual requirements here. For a new chat, open AGENTS.md and PROJECTS.json first.
