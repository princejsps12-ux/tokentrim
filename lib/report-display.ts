import type { CostEstimate } from "./cost-engine";

export const SAVINGS_BASIS_NOTE = "Savings are measured against public list pricing, not your billed amount.";

export const leverLabels: Record<CostEstimate["levers"][number]["id"], string> = {
  downgrade: "Model downgrade",
  caching: "Prompt caching",
  batch: "Batch API",
  routing: "Model routing",
  commitment: "Committed use",
};

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export function usd(amount: number) {
  return amount > 0 && amount < 0.01 ? "< $0.01" : dollars.format(amount);
}

export type ReportFigures = Pick<CostEstimate, "baselineCost" | "optimizedCost" | "totalSavings" | "primaryModel" | "routedModel">
  & { levers: Pick<CostEstimate["levers"][number], "id" | "savings">[] };
