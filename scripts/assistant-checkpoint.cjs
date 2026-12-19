"use strict";
// Advisory only: callers must independently verify evidence; no write authority.
function next(e={}) {
  if(e.conflictingIdentity===true) return "BLOCK_CONFLICT";
  for(const step of ["discover","baseline","plan","validateHash","artifact","approval","freshness","reconcile","pr","ci","merge","readBack"]) {
    if(step==="approval" && e.approval!==true) return "AWAIT_BOUND_APPROVAL";
    if(step==="freshness") {
      if(e.freshness==="MATERIAL") return "REPREPARE";
      if(e.freshness!=="NON_MATERIAL") return "VERIFY_FRESHNESS";
      continue;
    }
    if(step==="ci") {
      if(e.ci==="PENDING") return "POLL_CI";
      if(e.ci==="FAILED") return "DIAGNOSE_CI";
      if(e.ci==="SUCCESS" && /^[a-f0-9]{40}$/.test(e.prHead||"") && e.ciHead===e.prHead && e.requiredChecks===true) continue;
      return "VERIFY_CI";
    }
    if(e[step]!==true) return "DO_"+step.toUpperCase();
  }
  return "PUBLISHED";
}
function disposition(e={}, f) {
  const action=next(e);
  if(["PUBLISHED","AWAIT_BOUND_APPROVAL","BLOCK_CONFLICT"].includes(action)) return action;
  if(f && f.action===action && f.attempted===true && f.alternativesExhausted===true &&
      ["error","remedy","checkpoint"].every(k=>typeof f[k]==="string" && f[k].trim())) return "BLOCKED";
  return action;
}
module.exports={next,disposition};
