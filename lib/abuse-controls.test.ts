import { afterEach, describe, expect, it, vi } from "vitest";
import { clientIp, consumeQuota } from "./abuse-controls";
import { supabaseRest } from "./supabase-server";

vi.mock("./supabase-server", () => ({ supabaseRest: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.mocked(supabaseRest).mockReset();
});

describe("abuse controls", () => {
  it("uses the platform IP, normalizes IPv6 and ignores spoofable overrides", () => {
    const headers = new Headers({ "x-forwarded-for": "192.0.2.1", "x-vercel-forwarded-for": "2001:0db8:0000::1" });
    expect(clientIp(headers, true)).toBe("[2001:db8::1]");
    expect(clientIp(headers, false)).toBe("local");
    expect(clientIp(new Headers({ "x-forwarded-for": "192.0.2.1" }), true)).toBe("unknown");
  });

  it("sends only a keyed IP hash to the common database quota function", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "mock-key");
    vi.stubEnv("VERCEL", "1");
    vi.mocked(supabaseRest).mockResolvedValue("daily_limit");
    const headers = new Headers({ "x-vercel-forwarded-for": "192.0.2.4" });
    expect(await consumeQuota("intake", headers)).toBe("daily_limit");
    expect(supabaseRest).toHaveBeenCalledWith("rpc/tokentrim_consume_quota", {
      method: "POST",
      body: { p_action: "intake", p_ip_hash: expect.stringMatching(/^[a-f0-9]{64}$/) },
    });
  });

  it("fails closed if the shared quota check fails or is unconfigured", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(await consumeQuota("intake", new Headers())).toBe("unavailable");
    expect(supabaseRest).not.toHaveBeenCalled();
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "mock-key");
    vi.mocked(supabaseRest).mockRejectedValue(new Error("database unavailable"));
    expect(await consumeQuota("email", new Headers())).toBe("unavailable");
  });
});
