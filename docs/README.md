# Atlas — public documentation preview

This dependency-free static portal is a public-safe demonstration, not the private Application Factory knowledge base. The current repository is public. **Do not commit actual private project knowledge, credentials, Jira mappings, internal requirements, or execution records here.** The existing integration test file is not part of the site.

## Open or deploy
Serve this folder over HTTP (for example, `python -m http.server 8000 --directory docs` from the repository root). Do not use file:// because knowledge.json is fetched over HTTP.
For GitHub Pages: repository Settings > Pages > Deploy from a branch > main > /docs > Save. GitHub handles static deployment on subsequent pushes. The connector cannot change that setting. Expected project-site URL: https://huynhngocsonuit2000github.github.io/application-factory-knowledge/ (not verified live).

## Update through ChatGPT
- Read docs/knowledge.json and the relevant authorized canonical source first.
- For document edits, update the appropriate project features, modules, roadmap or decisions. Keep examples clearly marked.
- For diagrams, update nodes (stable id, label, sub, x, y, kind) and edges (from, to, label); node size 220x62. Keep nodes within width/height and verify edges refer to existing IDs. Supported kinds: experience, knowledge, service, delivery.
- Keep source and public projection separate; only publish explicitly approved public content. No secrets or private references. Never treat portal edits as approval to execute software development.
- Increment revision on content changes. Review diagram appearance, link routes, search, and responsive layout before publishing.
- Future: move this static site to a dedicated public docs repository and retain private canonical knowledge in a separate private repository. Use an explicit allowlist export; do not mirror the entire private repository.

## Design
Dark/light theme, responsive sidebar, per-application routes, full-text local search, data-driven diagrams with zoom, expansion and SVG export, contextual ChatGPT prompt copy, feature cards, module tables, roadmap and decision views. No framework or dependencies; no browser secrets and no backend. Docusaurus/MDX was considered but not used for this first deployable preview. The renderer uses escaped text and a constrained graph model, not arbitrary HTML/MDX from project knowledge.

## Verification
Run `node --check docs/app.js` and `node docs/validate.cjs` from root (Node required only for validation, not the site). Then open the HTTP preview on desktop and mobile and exercise search, routing, theme, diagram controls and prompt copy.
