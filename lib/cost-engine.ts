import { MODEL_PRICES, type ModelId } from "./pricing";
import type { Workload } from "./workload";

export const LEVER_ORDER = ["downgrade", "caching", "batch", "routing", "commitment"] as const;
export const ESTIMATE_ASSUMPTIONS = {
  cachedInputShare: 0.4,
  batchShare: 0.5,
  routedShare: 0.25,
  commitmentDiscount: 0.2,
} as const;

type Lever = (typeof LEVER_ORDER)[number];

export type CostEstimate = {
  baselineCost: number;
  optimizedCost: number;
  totalSavings: number;
  reportedSpend: number;
  primaryModel: ModelId;
  routedModel: ModelId | null;
  levers: { id: Lever; savings: number; remainingCost: number }[];
};

export function estimateCosts(workload: Workload): CostEstimate {
  const input = workload.monthlyInputTokens / 1_000_000;
  const output = workload.monthlyOutputTokens / 1_000_000;
  const assumptions = ESTIMATE_ASSUMPTIONS;

  function cost(model: ModelId, batchShare = 0, cachedShare = 0) {
    const prices = MODEL_PRICES[model];
    const synchronous = input * ((1 - cachedShare) * prices.input + cachedShare * prices.cachedInput)
      + output * prices.output;
    const batch = (input * prices.input + output * prices.output) * prices.batchMultiplier;
    return (1 - batchShare) * synchronous + batchShare * batch;
  }

  const baselineCost = cost(workload.model);
  const primaryModel = (workload.allowDowngrade && MODEL_PRICES[workload.model].lowerTier)
    || workload.model;
  const routedModel = workload.allowRouting ? MODEL_PRICES[primaryModel].lowerTier : null;
  const cachedShare = workload.cachingEligible ? assumptions.cachedInputShare : 0;
  const batchShare = workload.batchEligible && workload.latency === "offline"
    ? assumptions.batchShare
    : 0;

  const afterDowngrade = cost(primaryModel);
  const afterCaching = cost(primaryModel, 0, cachedShare);
  const afterBatch = cost(primaryModel, batchShare, cachedShare);
  const afterRouting = routedModel
    ? afterBatch - assumptions.routedShare * (afterBatch - cost(routedModel, batchShare, cachedShare))
    : afterBatch;
  const optimizedCost = workload.commitmentEligible
    ? afterRouting * (1 - assumptions.commitmentDiscount)
    : afterRouting;

  const costs = [baselineCost, afterDowngrade, afterCaching, afterBatch, afterRouting, optimizedCost];
  return {
    baselineCost,
    optimizedCost,
    totalSavings: baselineCost - optimizedCost,
    reportedSpend: workload.currentMonthlySpend,
    primaryModel,
    routedModel,
    levers: LEVER_ORDER.map((id, index) => ({
      id,
      savings: costs[index] - costs[index + 1],
      remainingCost: costs[index + 1],
    })),
  };
}
