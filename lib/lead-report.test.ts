import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { consumeQuota } from "./abuse-controls";
import { captureLead } from "./lead-report";
import { supabaseRest } from "./supabase-server";
import type { Workload } from "./workload";

vi.mock("./abuse-controls", () => ({ consumeQuota: vi.fn() }));
vi.mock("./supabase-server", () => ({ supabaseRest: vi.fn() }));

const workload: Workload = {
  useCase: "Support ticket summaries", provider: "openai", model: "gpt-5",
  monthlyInputTokens: 1_000_000, monthlyOutputTokens: 1_000_000, monthlyRequests: 1_000,
  currentMonthlySpend: 14, latency: "offline", cachingEligible: true, batchEligible: true,
  allowDowngrade: false, allowRouting: false, commitmentEligible: false,
};
const owner = "princepandey98489@gmail.com";
const leadId = "e4a06819-2adb-454e-9f4b-0d695968741b";
const quota = vi.mocked(consumeQuota);
const rest = vi.mocked(supabaseRest);

function form(email: string, trap = "") {
  const data = new FormData();
  data.set("email", email);
  data.set("companyWebsite", trap);
  return data;
}

beforeEach(() => {
  quota.mockReset().mockResolvedValue("allowed");
  rest.mockReset().mockResolvedValue([{ lead_id: leadId, message_id: null }]);
  vi.stubEnv("RESEND_API_KEY", "mock-key");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ id: "message-1" })));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("lead capture", () => {
  it("rejects invalid email addresses without spending quota", async () => {
    expect(await captureLead(form("bad@@example.com"), workload, new Headers())).toMatchObject({ error: true });
    expect(quota).not.toHaveBeenCalled();
    expect(rest).not.toHaveBeenCalled();
  });

  it("silently drops a filled honeypot", async () => {
    expect(await captureLead(form(owner, "robot"), workload, new Headers())).toMatchObject({ message: expect.any(String) });
    expect(quota).not.toHaveBeenCalled();
    expect(rest).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects leads over the per-IP limit", async () => {
    quota.mockResolvedValue("rate_limit");
    expect((await captureLead(form(owner), workload, new Headers())).message).toMatch(/Too many/);
    expect(rest).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("stores a normalized lead and its estimate for a sandbox-ineligible address without sending", async () => {
    expect((await captureLead(form("  User@Example.com "), workload, new Headers())).message).toMatch(/sandbox/);
    expect(rest).toHaveBeenCalledWith("rpc/tokentrim_capture_lead", {
      method: "POST",
      body: {
        p_email: "user@example.com", p_workload: workload,
        p_fingerprint: expect.stringMatching(/^[0-9a-f]{64}$/),
        p_estimate: expect.objectContaining({ baselineCost: 11.25 }),
      },
    });
    expect(quota).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps the owner's lead when the daily quota blocks email", async () => {
    quota.mockResolvedValueOnce("allowed").mockResolvedValueOnce("daily_limit");
    expect((await captureLead(form(owner), workload, new Headers())).message).toMatch(/daily delivery limit/);
    expect(rest).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("emails the owner a report and saves the provider receipt after acceptance", async () => {
    expect((await captureLead(form(owner), workload, new Headers())).message).toMatch(/was sent/);
    expect(quota.mock.calls.map(([action]) => action)).toEqual(["lead", "email"]);
    expect(fetch).toHaveBeenCalledWith("https://api.resend.com/emails", expect.objectContaining({
      headers: expect.objectContaining({ "Idempotency-Key": `tokentrim-report/${leadId}` }),
      body: expect.stringContaining("Monthly list-price baseline: $11.25"),
    }));
    const body = JSON.parse(vi.mocked(fetch).mock.calls[0][1]?.body as string);
    expect(body.to).toEqual([owner]);
    expect(body.from).toBe("TokenTrim <onboarding@resend.dev>");
    expect(body.text).toContain([
      "Savings are measured against public list pricing, not your billed amount.",
      "Amounts are estimates based on public list pricing and the selected savings options.",
    ].join("\n"));
    expect(rest).toHaveBeenLastCalledWith(`leads?id=eq.${leadId}`, expect.objectContaining({
      body: { resend_message_id: "message-1" },
    }));
  });

  it("avoids resending a report with a stored receipt", async () => {
    rest.mockResolvedValue([{ lead_id: leadId, message_id: "already-sent" }]);
    expect((await captureLead(form(owner), workload, new Headers())).message).toMatch(/was sent/);
    expect(fetch).not.toHaveBeenCalled();
    expect(quota).toHaveBeenCalledTimes(1);
  });

  it("lets an owner retry a provider rejection without discarding the lead", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 403 }));
    expect(await captureLead(form(owner), workload, new Headers())).toMatchObject({
      message: expect.stringMatching(/delivery could not be confirmed/), error: true,
    });
    expect(rest).toHaveBeenCalledTimes(1);
  });
});
