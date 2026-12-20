# Autonomous completion — assistant checkpoint runbook

For every clear planning/publication request execute the next supported operation within the same active turn. Do not substitute a status-only reply or handoff for work that can be completed. UNIFIED_REQUIREMENT.md, APPROVAL_PROTOCOL.md and ASSISTANT_HANDOFF.md retain all V3 wire, provenance and authorization gates.

1. Resolve actual latest knowledge/source HEAD, inspect pinned context and relevant code, approved scopes and merged changes. Distinguish new empty/README-only baseline, existing implemented baseline and unknown. For status compare deployed ticket coverage, commit ancestry and historical health; unequal SHAs alone do not establish pending deployment.
2. When scope is clear, choose agreed or proposed Feature/Plan mode and prepare complete frozen draft, compute real SHA-256, validate and preserve a recoverable artifact. Do not ask approval for internal steps. If user says "approve everything" before the frozen preview, prepare it now rather than stopping at missing hash.
3. Present one complete uniquely identified preview and one payload-bound approval. Do not retrospectively bind unseen content. Accept explicit natural language only in direct reply to that unique preview per APPROVAL_PROTOCOL.md; retain private evidence and exact canonical wire challenge.
4. After approval, compare actual relevant evidence: NON_MATERIAL retains historical pin/hash/approval; MATERIAL corrects plan and requires fresh approval only when hashed content changes; UNKNOWN must attempt evidence recovery. Never blindly repin. Reconcile path, branch, existing PR/merge and lost responses; do not duplicate or overwrite approved version.
5. Open trusted single-file PR, verify actual exact diff/bytes, required official CI at exact head and applicable job steps. Poll pending CI; diagnose failures. If base/head changes, repeat affected checks and freshness. Squash using expected head; read back at merge SHA and fresh main, verify canonical bytes/hash and provenance. Only then report Published.
6. Central owns ingress, Dry Run, Jira, worker, deploy and knowledge sync under independently verified local authorization. Publication is not downstream completion.

## State/next action

| Evidence | Action |
| --- | --- |
| Discovery, baseline, planning, validation, real hash or artifact incomplete | Execute next supported preparation step, try fallback if necessary. |
| Frozen preview ready, no bound approval | Await one explicit human approval. |
| Approved, unknown freshness | Recover relevant evidence, never guess. |
| Material drift | Prepare corrected draft, reapprove only if hashed content changes. |
| Lost write response / existing branch or PR | Reconcile before writing; resume same identity. |
| Same ID/version, different hash | Stop; conflict. |
| CI pending/missing/wrong head | Poll or retrieve evidence; no merge. |
| CI failure | Diagnose, repair only authorized issues without weakening gates. |
| CI success but merge/read-back missing | Execute remaining steps, not Published. |
| Verified publish | Receipt with ID/version/hash, canonical path, PR, CI head/run, merge and read-back. |
| Actual blocker | Attempted operation, real error, exhausted reasonable alternatives, checkpoint and actionable remedy. |

Record privately the immutable identity/hash/artifact, pinned and latest heads, relevant changed files and freshness reason, actual approval association/time, PR/head exact bytes, official CI jobs/steps, merge SHA and read-back. No private approval text or new wire fields. Continue until verified publication, necessary human decision, actual blocker, cancellation or active-turn limit. If CI is still pending at the limit, report Pending with resumable run/head; no background promise. Never treat unattempted validation/transfer/PR as a blocker.

## Regression model

scripts/assistant-checkpoint.cjs is an advisory next-action selector based on independently verified evidence, exercised in tests/requirement-v3.cjs by the existing official workflow. It does not fetch evidence, interpret user intent, authorize writes or prove publication. All existing schemas, canonical hash, exact challenge, immutable inbox, provenance and local authorization checks remain authoritative. Passing this model does not prove live Central integration or guarantee every LLM execution. Documentation PRs are separate from requirement publication.

## Deterministic remote preparation
For public-safe drafts authorized for public disclosure, prefer the executable intake service in REQUIREMENT_SERVICE.md: commit the single unapproved draft to a dedicated non-mergeable intake branch, then read the exact push CI/hash/artifact. This removes local compute dependency without changing V3 approval or publication trust. Source/semantic overlap checks remain required; no automatic approval, merge of intake, Central authorization or private disclosure.


## Design binary transfer recovery
For pre-freeze design ZIP/PNG transport follow knowledge/DESIGN_ARTIFACT_TRANSPORT.md (in knowledge/ files, the same-directory runbook). Attempt a supported bounded exact-byte local-to-connector transfer before declaring binary-tool failure; use the independently verified Factory Central ZIP bridge if necessary. Keep original package, manifest SHA and checkpoint; verify actual candidate PR, required CI, merged/current-main bytes before freezing. Public-safe design publication is separate from the single bound requirement approval. Never activate Jira/workers or relax existing gates.
