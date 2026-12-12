# Greenfield Project Intake 1.0 — publication before source onboarding

A new project can be discussed and planned without a source repository. Resolve against current PROJECTS.json and pinned docs/knowledge.json. If unregistered, use this contract; do not create a source repo or register a placeholder just to publish. Do not claim implemented modules or verified architecture. Existing registered project requirements remain V2.0, unchanged.

## Workflow
Product Discussion -> explicit Product Approval -> explicit Feature/Plan Mode -> complete Ticket Preview/refinement -> freeze Greenfield candidate -> real validator/hash -> show full frozen public-safe payload -> bound Approve & Publish (combined ticket plan and exact payload approval, or plan-only approval followed by bound final approval) -> fresh same-repo single-file PR -> head-specific CI -> squash merge with expected head SHA -> read back immutable bytes/main. Product or plan-only approval does not authorize publication. Scope or plan changes invalidate applicable approvals. Preserve approved scope and stable tasks when migrating an already approved conversation; do not silently reconstruct missing ticket details.

## Contract
Use schemas/greenfield.draft.schema.json and schemas/greenfield.approved.schema.json. Same product/task fields and DAG rules as V2, except schemaVersion is "greenfield-1.0", sourceRepository/sourceCommit are forbidden, projectName is mandatory, executionEligible is always false. All impacted module IDs must be proposed in newModules and assigned to tasks. Pin real knowledgeCommit and knowledgeRevision; projectId must be absent from the pinned snapshot. Check current registry and material knowledge drift before publication; if registered in the meantime, stop and replan V2. No fabricated source pins, placeholder registry records or automatic repository creation. Keep full product, constraints, architecture, acceptance criteria, testing and task details in public-safe payload fields. Planning mode remains conversation metadata, not a schema field.

Canonical JSON, SHA-256, approval fields, version continuity, byte constraints and 2 MiB limit follow V2. Distinct exact challenge: APPROVE GREENFIELD <id> v<version> sha256:<hash>. Approved path: requirements/greenfield/<projectId>/<requirementId>/vNNNN.json. Append only. Never reuse a requirement ID between the two inboxes. Use a new UUID v4 with REQ- prefix. No mixed publication PRs; CI checks both inboxes. CI is content validation, not identity proof.

Commands:
- node scripts/greenfield.cjs validate <draft.json> <pinned-knowledge.json> <knowledge-commit>
- node scripts/greenfield.cjs approve <draft.json> <pinned-knowledge.json> <knowledge-commit> "<exact approval statement>" <UTC-seconds>
- node tests/greenfield.cjs
- node scripts/validate-approved-inbox.cjs

## Execution boundary and promotion
Approved means approved for publication of planning data ONLY. Greenfield intake is never eligible for Jira or Worker execution. Existing Handler must ignore this path. Factory Central intake-only support remains future work. Atlas discovers published greenfield plans as a read-only Planned projection, without adding placeholder registry entries; they do not provision Jira, create repositories or enable polling. Onboarding is a later, explicitly authorized step: real repository/source commit, reviewed registry/knowledge snapshot, material plan review and a new V2 payload with fresh ID and exact approval. Preserve immutable intake; record correlation and idempotency locally. Only the existing trusted V2 ingress and human Jira review can authorize provisioning and execution. Never put private source, financial records, credentials or Jira operational data in the public repo.

No existing approved requirement, project registry, knowledge revision or runtime switch is changed by introducing this contract.

## One-click final approval (V2.6 UX)
Read knowledge/ONE_CLICK_PUBLICATION.md. After product approval and interactive ticket planning, freeze and validate the exact complete public-safe payload BEFORE offering the final action. Present one clearly labeled Approve & Publish control bound to the exact existing approval challenge. Clicking sends that exact challenge as a user message; no manual hash copying. This action confirms the displayed ticket plan and publication together if ticket plan approval is still pending. Separate plan-only approval remains optional and never authorizes publication. Never fabricate a user action, use a generic unbound OK, publish before approval or silently change hashed content. Existing schemas and wire approval strings are unchanged. If the control is unavailable, show the exact challenge as fallback. After approval, continue the trusted PR workflow automatically, without asking for another approval unless material content changes.
