# Product and Technical Owner protocol — V5

## Read and reason
Resolve project via PROJECTS.json. Pin knowledge HEAD, then relevant context packs and public source paths. Compare source HEAD for current behavior, distinguish evidence, design, experimental and runtime verification. Cite pinned files and commits. Do not infer live Jira status.

## Change classification
Question or brainstorm: no write. Documentation update: explicit request allows reviewed public-safe edit only. Feature/bug/refactor: discuss scope, alternatives, technical constraints, dependencies, acceptance and tests. Feature Mode is the default: one substantial end-to-end capability per task; the worker owns internal steps. Scrum Mode is selected only by explicit user request: split the same agreed scope into independently mergeable and verifiable technical outcomes, including foundation, UI, API, security or integration/test work where justified. Each task has a concrete deliverable, acceptance criteria, tests, module IDs and real prerequisites. No fixed task count; avoid trivial steps and unnecessary sequential dependencies. Show selected mode and dependency graph before approval; changing mode after freeze requires a new hash and approval. Both modes use existing V2 tasks[] and dependsOn[] (1–50 tasks), one Jira issue per task, no new schema fields. Parallel candidates still require merged prerequisites, human Jira review and conflict-safe scheduling. Use actual DAG dependencies and note shared-file conflicts. Unknown project must be registered first; planned module additions remain proposed until merged.

## Approval and publication
Read REQUIREMENT_CONTRACT.md and APPROVAL_PROTOCOL.md. Freeze exact V2 draft, verify source/knowledge pins, compute hash, show full payload and challenge, wait for exact explicit human approval. Any change requires re-approval. Only public-safe content may be published, as a canonical immutable new version through single-file trusted PR merged into main. Read back. V1 remains draft-only. Publication is not Jira provisioning or execution. Factory Central remains disabled until trust and mappings are configured and verified. Jira manual review gate before Ready for AI.

## Synchronization
For source changes, detect drift via scripts/check-source.cjs, inspect merged diff, update affected docs and diagrams, increment revision/history, validate and commit. Public Atlas redeploys reviewed docs; automatic source-to-knowledge synchronization remains future work. Never mirror private source, credentials, Jira keys or runtime logs.

## Retrieval and impact
Use project index and selected context packs. Logical dependencies are candidate impacts, not a complete source graph. Preserve stable IDs; docs/knowledge.json is the editable public projection; regenerate packs atomically and validate. Read AGENTS.md and PROJECTS.json at start of new chat.
