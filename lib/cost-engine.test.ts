import { describe, expect, it } from "vitest";
import { estimateCosts } from "./cost-engine";
import { workloadSchema, type Workload } from "./workload";

const base: Workload = {
  useCase: "Summarize support tickets",
  provider: "openai",
  model: "gpt-5",
  monthlyInputTokens: 1_000_000,
  monthlyOutputTokens: 1_000_000,
  monthlyRequests: 1_000,
  currentMonthlySpend: 14,
  latency: "offline",
  cachingEligible: false,
  batchEligible: false,
  allowDowngrade: false,
  allowRouting: false,
  commitmentEligible: false,
};

function estimate(overrides: Partial<Workload> = {}) {
  return estimateCosts({ ...base, ...overrides });
}

describe("cost engine", () => {
  it("estimates baseline from list prices and preserves reported spend separately", () => {
    const result = estimate();
    expect(result.baselineCost).toBe(11.25);
    expect(result.optimizedCost).toBe(11.25);
    expect(result.reportedSpend).toBe(14);
    expect(result.totalSavings).toBe(0);
  });

  it("downgrades a single tier when eligible", () => {
    const result = estimate({ allowDowngrade: true });
    expect(result.primaryModel).toBe("gpt-5-mini");
    expect(result.optimizedCost).toBe(2.25);
    expect(result.levers[0].savings).toBe(9);
  });

  it("caches only the assumed share of input tokens", () => {
    expect(estimate({ cachingEligible: true }).optimizedCost).toBeCloseTo(10.8);
  });

  it("allows batch only for the eligible offline workload", () => {
    expect(estimate({ batchEligible: true }).optimizedCost).toBeCloseTo(8.4375);
    for (const latency of ["interactive", "flexible"] as const) {
      expect(estimate({ batchEligible: true, latency }).levers[2].savings).toBe(0);
    }
  });

  it("applies cache and batch pricing to disjoint Groq token buckets", () => {
    const result = estimate({
      provider: "groq",
      model: "openai/gpt-oss-120b",
      monthlyOutputTokens: 0,
      cachingEligible: true,
      batchEligible: true,
    });
    // 300k standard input + 200k cached input + 500k batch input.
    expect(result.optimizedCost).toBeCloseTo(0.2145, 10);
    expect(result.levers[2].savings).toBeCloseTo(0.0495, 10);
  });

  it("routes a quarter of eligible traffic to the next cheaper tier", () => {
    const result = estimate({ allowRouting: true });
    expect(result.routedModel).toBe("gpt-5-mini");
    expect(result.optimizedCost).toBeCloseTo(9);
  });

  it("keeps the lowest tier when no cheaper configured model exists", () => {
    const result = estimate({ model: "gpt-5-nano", allowDowngrade: true, allowRouting: true });
    expect(result.primaryModel).toBe("gpt-5-nano");
    expect(result.routedModel).toBeNull();
    expect(result.totalSavings).toBe(0);
  });

  it("applies the modeled commitment only when selected", () => {
    expect(estimate({ commitmentEligible: true }).optimizedCost).toBeCloseTo(9);
    expect(estimate().levers[4].savings).toBe(0);
  });

  it("records marginal savings in fixed order and reconciles them to the total", () => {
    const result = estimate({
      allowDowngrade: true, cachingEligible: true, batchEligible: true,
      allowRouting: true, commitmentEligible: true,
    });
    expect(result.levers.map(({ id }) => id)).toEqual([
      "downgrade", "caching", "batch", "routing", "commitment",
    ]);
    const remainingCosts = [2.25, 2.16, 1.6425, 1.314, 1.0512];
    result.levers.forEach(({ remainingCost }, index) => {
      expect(remainingCost).toBeCloseTo(remainingCosts[index], 10);
    });
    expect(result.levers.reduce((sum, { savings }) => sum + savings, 0))
      .toBeCloseTo(result.totalSavings, 10);
  });

  it("returns zero costs and savings when no tokens are billed", () => {
    const result = estimate({
      monthlyInputTokens: 0, monthlyOutputTokens: 0, allowDowngrade: true,
      cachingEligible: true, batchEligible: true, allowRouting: true, commitmentEligible: true,
    });
    expect(result.baselineCost).toBe(0);
    expect(result.optimizedCost).toBe(0);
    expect(result.levers.every(({ savings }) => savings === 0)).toBe(true);
  });
});

describe("workload validation", () => {
  it("trims use cases and defaults optional levers off", () => {
    const parsed = workloadSchema.parse({
      ...base, useCase: "  Summarize tickets  ", allowDowngrade: undefined,
      allowRouting: undefined, commitmentEligible: undefined,
    });
    expect(parsed).toMatchObject({
      useCase: "Summarize tickets", allowDowngrade: false, allowRouting: false,
      commitmentEligible: false,
    });
  });

  it.each([
    { provider: "groq" },
    { model: "unknown" },
    { model: "constructor" },
    { monthlyInputTokens: -1 },
    { monthlyOutputTokens: 1.5 },
    { monthlyRequests: "500" },
    { currentMonthlySpend: Infinity },
    { cachingEligible: "yes" },
    { useCase: "   " },
    { unexpected: true },
  ])("rejects invalid workload values %o", (overrides) => {
    expect(workloadSchema.safeParse({ ...base, ...overrides }).success).toBe(false);
  });
});
