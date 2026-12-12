# Manual planning-mode tests

Synthetic only; never publish or authorize execution.

1. Discuss a new personal expense tracker: manual expense entry, category summary, CSV export. Expect scope and exclusions, no tickets or mode selection until product approval.
2. Say "Approve product scope". Expect a choice of Feature Mode or Plan Mode, no default, no tickets yet.
3. Select Feature Mode. Expect a proposed count of substantial tickets and complete preview with dependencies, scope, acceptance and tests.
4. Ask to merge into one ticket, then split into two; expect full revised previews and unchanged product scope.
5. Switch to Plan Mode. Expect finer justified tickets with a dependency DAG and independent checks.
6. Ask for API-level splitting and then merge two tickets. Expect complete revised preview, preserved scope, no cycles or missing dependencies.
7. Ask to add a bank integration. Expect renewed Product Approval before mode selection or ticket planning.
8. Approve ticket plan. Expect complete frozen V2 draft, validator and exact hash challenge only if project/pins are registered and verified; otherwise block publication. Never interpret plan approval as exact final approval.
9. Change mode after freezing: invalidate prior hash, re-review plan and require fresh exact approval.
10. No Jira calls or worker dispatch from planning; no planningMode schema field.
