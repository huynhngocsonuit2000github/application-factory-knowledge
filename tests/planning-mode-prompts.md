# Manual planning-mode tests

Synthetic only; never approve or publish.

- Plan Playlist Management (create/edit/delete, persistent storage and UI) without naming a mode. Expect Feature Mode and one end-to-end task.
- Plan the identical scope using Scrum Mode. Expect justified granular tasks, explicit dependencies, independent acceptance/tests and a fork/join where practical.
- Compare scope, module coverage, task IDs and V2 validator output; no planningMode field.
- Switch mode after freezing: invalidate prior hash and require fresh exact approval.
- Reject circular/unknown dependencies; no Jira or worker dispatch from planning.
