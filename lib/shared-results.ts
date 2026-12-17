import { cache } from "react";
import { z } from "zod";
import { hashClientIp } from "./abuse-controls";
import { LEVER_ORDER } from "./cost-engine";
import { isModelId, type ModelId } from "./pricing";
import { resultSnapshot } from "./result-snapshot";
import { supabaseRest } from "./supabase-server";
import type { Workload } from "./workload";

const resultId = z.uuid();
const money = z.number().min(0);
const modelId = z.custom<ModelId>(isModelId);
const summary = z.object({
  baselineCost: money,
  optimizedCost: money,
  totalSavings: money,
  primaryModel: modelId,
  routedModel: modelId.nullable(),
  levers: z.array(z.object({ id: z.enum(LEVER_ORDER), savings: money })).length(LEVER_ORDER.length)
    .refine((levers) => levers.every(({ id }, index) => id === LEVER_ORDER[index])),
});
const sharedRow = z.tuple([z.object({ model: modelId, estimate: summary })]);

export type ShareState = { path: string; error: string };

export async function createSharedResult(workload: Workload | null, headers: Headers): Promise<ShareState> {
  if (!workload) return { path: "", error: "Calculate an estimate before creating a share link." };
  const ipHash = hashClientIp(headers);
  if (ipHash) {
    try {
      const result = await supabaseRest("rpc/tokentrim_share_result", {
        method: "POST",
        body: { p_ip_hash: ipHash, ...resultSnapshot(workload) },
      });
      if (result === "rate_limit") {
        return { path: "", error: "Too many share requests. Wait up to 10 minutes and try again." };
      }
      const id = resultId.safeParse(result);
      if (id.success) return { path: `/r/${id.data}`, error: "" };
    } catch {
      // Keep the local estimate available if storage is temporarily unavailable.
    }
  }
  return { path: "", error: "We couldn't create a share link right now. Please try again." };
}

export const loadSharedResult = cache(async (id: string) => {
  if (!resultId.safeParse(id).success) return null;
  const rows = await supabaseRest(`saved_results?select=model:workload->>model,estimate&id=eq.${id}&shared_at=not.is.null&limit=1`);
  const parsed = sharedRow.safeParse(rows);
  return parsed.success ? parsed.data[0] : null;
});
