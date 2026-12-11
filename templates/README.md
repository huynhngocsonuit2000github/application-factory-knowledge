# Requirement templates
- `requirement.draft.json`: legacy V1 draft for current public knowledge; never executable.
- `requirement.v2.draft.json`: synthetic V2 example pinned to historical revision 4; validate with `tests/fixtures/knowledge-rev4.json` and SHA 258d99abf7b325a8b8df833b7a45cdfe853664de. Never publish this example under the approved inbox.
- Generate an approved example during tests using `approve()`; no synthetic approved file is placed in the inbox. For real work use the latest verified project snapshot, fresh UUID and exact human approval.
