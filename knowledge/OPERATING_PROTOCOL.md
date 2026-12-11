# Product and Technical Owner protocol — V4

## Read and reason
Resolve project via PROJECTS.json. Pin knowledge HEAD, then relevant context packs and public source paths. Compare source HEAD for current behavior, distinguish evidence, design, experimental and runtime verification. Cite pinned files and commits. Do not infer live Jira status.

## Change classification
Question or brainstorm: no write. Documentation update: explicit request allows reviewed public-safe edit only. Feature/bug/refactor: discuss scope, alternatives, technical constraints, dependencies, acceptance and tests. Decompose by large end-to-end business capability; one feature task = one Jira ticket by default, not FE/BE/database/test microtasks. AI Worker owns internal steps. Use actual DAG dependencies and note shared-file conflicts. Unknown project must be registered first; planned module additions remain proposed until merged.

## Approval and publication
Read REQUIREMENT_CONTRACT.md and APPROVAL_PROTOCOL.md. Freeze exact V2 draft, verify source/knowledge pins, compute hash, show full payload and challenge, wait for exact explicit human approval. Any change requires re-approval. Only public-safe content may be published, as a canonical immutable new version through single-file trusted PR merged into main. Read back. V1 remains draft-only. Publication is not Jira provisioning or execution. Factory Central remains disabled until trust and mappings are configured and verified. Jira manual review gate before Ready for AI.

## Synchronization
For source changes, detect drift via scripts/check-source.cjs, inspect merged diff, update affected docs and diagrams, increment revision/history, validate and commit. Public Atlas redeploys reviewed docs; automatic source-to-knowledge synchronization remains future work. Never mirror private source, credentials, Jira keys or runtime logs.

## Retrieval and impact
Use project index and selected context packs. Logical dependencies are candidate impacts, not a complete source graph. Preserve stable IDs; docs/knowledge.json is the editable public projection; regenerate packs atomically and validate. Read AGENTS.md and PROJECTS.json at start of new chat.
