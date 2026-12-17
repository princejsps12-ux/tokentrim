import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { supabaseRest } from "./supabase-server";

export type QuotaAction = "intake" | "lead" | "email";
export type QuotaResult = "allowed" | "rate_limit" | "daily_limit" | "unavailable";

export function clientIp(headers: Headers, hosted: boolean) {
  if (!hosted) return "local";
  const candidate = headers.get("x-vercel-forwarded-for")?.trim() ?? "";
  const version = isIP(candidate);
  if (version === 4) return candidate;
  if (version === 6) return new URL(`http://[${candidate}]`).hostname;
  return "unknown";
}

export function hashClientIp(headers: Headers) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  const ip = clientIp(headers, process.env.VERCEL === "1");
  return createHmac("sha256", key).update(`tokentrim-ip:${ip}`).digest("hex");
}

export async function consumeQuota(action: QuotaAction, headers: Headers): Promise<QuotaResult> {
  const hash = hashClientIp(headers);
  if (!hash) return "unavailable";

  try {
    const result = await supabaseRest("rpc/tokentrim_consume_quota", {
      method: "POST",
      body: { p_action: action, p_ip_hash: hash },
    });
    return result === "allowed" || result === "rate_limit" || result === "daily_limit"
      ? result
      : "unavailable";
  } catch {
    return "unavailable";
  }
}
