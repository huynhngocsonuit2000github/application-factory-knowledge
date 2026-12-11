# Requirement templates
- `requirement.draft.json`: legacy V1 draft for current public knowledge; never executable.
- `requirement.v2.draft.json`: synthetic V2 example pinned to historical revision 4; validate with `tests/fixtures/knowledge-rev4.json` and SHA 258d99abf7b325a8b8df833b7a45cdfe853664de. Never publish this example under the approved inbox.
- `requirement.approved.example.json`: canonical synthetic approved example outside the inbox. Hash verified independently with Python and checked by Node tests. This is not evidence of real approval. The sample UUID is reserved and rejected by the inbox validator. For real work use the latest verified project snapshot, fresh UUID and exact human approval.
