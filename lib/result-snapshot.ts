import { createHash } from "node:crypto";
import { estimateCosts } from "./cost-engine";
import type { Workload } from "./workload";

export function resultSnapshot(workload: Workload) {
  const estimate = estimateCosts(workload);
  return {
    p_fingerprint: createHash("sha256").update(JSON.stringify([workload, estimate])).digest("hex"),
    p_workload: workload,
    p_estimate: estimate,
  };
}
