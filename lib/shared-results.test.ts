import { afterEach, describe, expect, it, vi } from "vitest";
import { estimateCosts } from "./cost-engine";
import { createSharedResult, loadSharedResult } from "./shared-results";
import { supabaseRest } from "./supabase-server";
import type { Workload } from "./workload";

vi.mock("./supabase-server", () => ({ supabaseRest: vi.fn() }));

const id = "c51e7901-f6f0-44bb-8c21-8a3c40c915de";
const workload: Workload = {
  useCase: "Internal support workflow",
  provider: "openai",
  model: "gpt-5",
  monthlyInputTokens: 1_000_000,
  monthlyOutputTokens: 1_000_000,
  monthlyRequests: 1_000,
  currentMonthlySpend: 14,
  latency: "offline",
  cachingEligible: true,
  batchEligible: true,
  allowDowngrade: true,
  allowRouting: true,
  commitmentEligible: true,
};
const rest = vi.mocked(supabaseRest);

afterEach(() => {
  vi.unstubAllEnvs();
  rest.mockReset();
});

describe("share links", () => {
  it("creates a share link from a validated workload snapshot", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "unit-test-key");
    rest.mockResolvedValue(id);
    expect(await createSharedResult(workload, new Headers())).toEqual({ path: `/r/${id}`, error: "" });
    expect(rest).toHaveBeenCalledWith("rpc/tokentrim_share_result", {
      method: "POST",
      body: {
        p_ip_hash: expect.stringMatching(/^[a-f0-9]{64}$/),
        p_workload: workload,
        p_estimate: estimateCosts(workload),
        p_fingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
      },
    });
  });

  it("gives a clear error when the share limit is reached", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "unit-test-key");
    rest.mockResolvedValue("rate_limit");
    expect(await createSharedResult(workload, new Headers())).toEqual({
      path: "", error: expect.stringContaining("Too many share requests"),
    });
  });

  it("requires an estimate before sharing", async () => {
    expect((await createSharedResult(null, new Headers())).error).toMatch(/Calculate an estimate/);
    expect(rest).not.toHaveBeenCalled();
  });

  it("validates IDs before making a database request", async () => {
    expect(await loadSharedResult("not-a-result")).toBeNull();
    expect(rest).not.toHaveBeenCalled();
  });

  it("returns only report figures from an explicitly published result", async () => {
    rest.mockResolvedValue([{ model: workload.model, estimate: estimateCosts(workload), workload }]);
    const report = await loadSharedResult(id);
    expect(report).toMatchObject({ model: "gpt-5", estimate: { baselineCost: 11.25 } });
    expect(report).not.toHaveProperty("workload");
    expect(report?.estimate).not.toHaveProperty("reportedSpend");
    expect(report?.estimate.levers[0]).not.toHaveProperty("remainingCost");
    expect(rest).toHaveBeenCalledWith(expect.stringContaining(`id=eq.${id}&shared_at=not.is.null`));
  });

  it("returns no report when the result is missing or private", async () => {
    rest.mockResolvedValue([]);
    expect(await loadSharedResult(id)).toBeNull();
  });

  it("rejects a stored report with invalid figures", async () => {
    rest.mockResolvedValue([{ model: workload.model, estimate: { ...estimateCosts(workload), baselineCost: -1 } }]);
    expect(await loadSharedResult(id)).toBeNull();
  });
});
