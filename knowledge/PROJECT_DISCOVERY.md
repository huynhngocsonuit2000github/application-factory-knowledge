# Project discovery — complete read-only public inventory

For every question about which projects exist, project counts, or project selection (including Vietnamese "hiện tại đang có bao nhiêu project"), discover ALL public projects, not just registered source snapshots. This is mandatory even if the current chat is scoped to a single project. Never use chat memory, examples in this document, a search index, or PROJECTS.json alone as a complete inventory.

## One pinned snapshot
1. Resolve the current main commit of this knowledge repository. Pin all reads below to that exact commit, not to independently moving main URLs.
2. Read PROJECTS.json and docs/knowledge.json. Registered IDs are PROJECTS.json projects[].id; names are docs/knowledge.json projects[].name matched by projectId. Verify they agree.
3. Enumerate both canonical requirements/approved/<projectId>/<requirementId>/vNNNN.json and historical requirements/greenfield/ paths. If tree is truncated enumerate all subdirectories or report incomplete discovery. Validate actual envelopes against their original schema, path and recorded approval. Group by stable projectId and latest version per requirement ID; registered IDs take precedence. No distinction between new and existing project publication.
4. For each unregistered discovered ID, check optional docs/project-links/<projectId>.json at the same commit. Valid metadata with status onboarded and executionEligible false means Onboarded (public metadata recorded); a confirmed absent file means Planned. Access errors or invalid metadata mean onboarding status unknown, not Planned. Registered projects remain Registered. An orphan metadata file does not independently create a project.
5. List every unique project with name, ID, status, execution boundary and pinned evidence links. Report total and breakdown (Registered, Planned, Onboarded, Unknown where applicable). If any required inventory source cannot be fully read/validated, label the result partial, state which source failed, and never present a definitive total. Metadata errors do not erase a discovered project. Never infer live Jira or Worker state.

Use node scripts/list-projects.cjs main in a current local clone (fetch main first, or use origin/main after fetching). It pins the requested ref and reads committed files only, sharing Atlas's unified requirement and metadata readers. In connector-only chats, perform steps 1–5 directly using repository tree/directory and file reads; do not stop at the registry. Report the exact commit and cite paths.

## Boundaries
This is a derived inventory, not a new mutable registry. PROJECTS.json remains the registered source-snapshot registry for historical V2 and source knowledge. Do not add fake source pins, duplicate planned projects there, change approved envelopes, or enable execution. Onboarding metadata is optional and subject to public disclosure authorization. The public inventory cannot enumerate private/local-only projects. No requirement approval or runtime permission follows from discovery.

## Atlas navigation grouping
Atlas groups Registered source snapshots and Onboarded projects under Registered projects in the application selector. The Onboarded label remains visible until verified source knowledge is registered. Planned projects have no published onboarding metadata; Unknown is separate. Keep the four distinct evidence statuses in inventory reports. Classification automatically follows validated public metadata, not Jira completion, source link visibility or task counts. This is a presentation change only.

## Autonomous completion checkpoint
Follow AUTONOMOUS_COMPLETION.md for next action and exit conditions. Unfinished internal operations are not blockers: execute supported steps and preserve evidence. Unequal SHAs alone do not establish pending deployment; verify actual coverage and ancestry. All immutable payload, approval, CI, provenance and local authorization gates remain unchanged.
