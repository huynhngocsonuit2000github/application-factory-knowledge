# Atlas V2 — reviewed public knowledge projection

The site is public and serves static documents from docs/ on main. It is not the private canonical knowledge store. Do not add private data, credentials, internal Jira mapping, copies of actual approved requirement files, or runtime logs. Existing POC file is not executable.

Read ../AGENTS.md and ../PROJECTS.json before editing. The rendering contract is knowledge.json (schemaVersion 1). Each application has stable projectId, route id, source repository/branch/commit, product features, modules, detail pages, decisions and diagrams. Revision and history track content changes separately from source releases. Source-grounded entries must cite public pinned references. Experimental and proposed behavior must remain labeled.

Diagram types include C4-style context/container, logical dependencies, state and data flow; these are structured graph visualizations, not a full UML sequence editor. Nodes are 220x62 with explicit coordinates and stable IDs. Edges reference existing nodes. Update model and evidence together. Run node --check docs/app.js and node docs/validate.cjs. Serve via HTTP for browser checks; branch-based Pages rebuilds on main pushes. See ../knowledge/OPERATING_PROTOCOL.md.

Private canonical store, reviewed automated export, Jira/worker and post-merge AI synchronizer are not implemented here.

## V3 AI owner workspace
Stable feature/module IDs, topic packs, contextual prompts, logical impact explorer and clickable diagram nodes. Edit docs/knowledge.json, regenerate with node scripts/build-context.cjs, verify with --check and node docs/validate.cjs. Public drafts validate using node tests/contracts.cjs; no execution enabled.

## Approved Requirements viewer
The Management navigation includes a read-only Approved Requirements page. It discovers canonical public inbox paths for the selected project from a pinned current-main tree and fetches those exact public JSON files at that commit. It displays only title, objective, IDs, version, recorded approval time, tasks/dependencies and pinned links; no private data, credentials, operational receipts or Jira status. This is a browsing convenience, not the trusted Factory Central ingress validator. Public GitHub network/API limits are shown as errors with a repository fallback link. No new generated files are required in single-file publication PRs. UI-only navigation changes do not change the knowledge snapshot revision.

## Planned projects
Atlas reads public Greenfield Intake records from current main, pins each fetch to the discovered commit, groups versions by project, and exposes a Planned project selector with scope, technical requirements, modules, acceptance criteria, ticket details and dependency waves. Registered projects take precedence. No source registry or runtime changes. If GitHub public API fails, registered documentation remains available with an error and inbox link. Run node docs/greenfield.test.cjs and node docs/requirements.test.cjs.

## Planned workspace
All published unregistered projects have a shared 13-page read-only workspace with overview, product requirements, rules, proposed technical architecture, module ownership, task dependency graph, API/data evidence views, quality, roadmap, history and AI prompts. API/data sections match explicit approved text; no new design or implementation evidence is inferred. Task DAG edges are prerequisites, not code dependencies or runtime status. `node docs/planned.test.cjs` checks both published intakes.

## Knowledge vs Management
Product/technical documentation is independent from delivery management. Overview, feature descriptions, illustrative user stories, conceptual architecture, component responsibilities, API contract behavior, data model and quality contain no ticket IDs or task cards. Management alone shows approved requirements, tasks, dependency DAG, waves and version history. The optional editorial projection (planned-knowledge.js) is bound to the exact approved payload hash and must not introduce new approved scope. Other or changed projects use an automatic product/technical projection from approved text; missing details are explicitly marked, not fabricated. A separate editorial update may enrich documentation without editing immutable requirements. Runtime progress is never inferred.

## Public project connections
Optional docs/project-links/<projectId>.json records show verified local onboarding metadata on project Overview. Links may be redacted. Planned design remains separate from source verification and execution. No public metadata changes approved requirements or the registered snapshot. See ../knowledge/PROJECT_ONBOARDING.md.

## Complete project inventory
For assistant and CLI discovery use ../knowledge/PROJECT_DISCOVERY.md and `node scripts/list-projects.cjs HEAD`. This is a derived read-only inventory, not an execution registry; Atlas discovers the same sources. CI tests cover actual published projects and deduplication.

## Unified V3
Atlas discovers approved V3 and historical V2/Greenfield records together. Existing immutable paths remain readable. Registered documentation takes precedence. Public display is not local Jira or Worker authorization. See ../knowledge/UNIFIED_REQUIREMENT.md.

## Jira sync-back
Management shows verified-by-Central snapshots from docs/jira-sync/ with observation time and issue links. See ../knowledge/JIRA_SYNC_BACK.md. No live Jira API from Atlas.

## Compact Management
Shared four-page Management for registered and planned projects: Status Overview, Upcoming Features, Approved Requirements and Approval History. Status derives from published Jira 1.0/1.1 observations; no snapshot is unknown. Latest versions drive active counts, all versions appear in history. Task graphs and detail remain in immutable JSON and AI context. No change to product/technical evidence or execution.

## Application selector lifecycle
The Registered projects group includes source-snapshot registry entries and intake projects with validated public onboarding metadata (labeled Onboarded). Confirmed absent metadata stays Planned; failed or invalid metadata is shown as Unknown. The existing Factory Central metadata sync automatically moves projects between groups on refresh. Keep stable route IDs and intake documents; onboarding does not imply a verified source snapshot, implementation or execution permission. No registry edits or requirement republication are needed.
