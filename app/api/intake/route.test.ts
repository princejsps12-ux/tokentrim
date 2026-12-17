import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { consumeQuota } from "../../../lib/abuse-controls";
import { extractWorkload } from "../../../lib/intake";

vi.mock("../../../lib/abuse-controls", () => ({ consumeQuota: vi.fn() }));
vi.mock("../../../lib/intake", async (original) => ({
  ...await original<typeof import("../../../lib/intake")>(),
  extractWorkload: vi.fn(),
}));

function request(description: string) {
  return new Request("https://tokentrim.example/api/intake", {
    method: "POST",
    body: JSON.stringify({ description }),
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("intake quota", () => {
  it("blocks Groq when the global daily spend limit is reached", async () => {
    vi.stubEnv("GROQ_API_KEY", "mock-key");
    vi.mocked(consumeQuota).mockResolvedValue("daily_limit");
    const response = await POST(request("Monthly API workload"));
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ ok: false, message: expect.stringMatching(/daily AI budget/) });
    expect(extractWorkload).not.toHaveBeenCalled();
  });

  it("fails to manual intake if the quota store is unavailable", async () => {
    vi.stubEnv("GROQ_API_KEY", "mock-key");
    vi.mocked(consumeQuota).mockResolvedValue("unavailable");
    expect((await POST(request("Monthly API workload"))).status).toBe(503);
    expect(extractWorkload).not.toHaveBeenCalled();
  });
});
