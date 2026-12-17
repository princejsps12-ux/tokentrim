import { consumeQuota } from "../../../lib/abuse-controls";
import { INTAKE_FALLBACK, MAX_DESCRIPTION_LENGTH } from "../../../lib/intake-copy";
import { extractWorkload, intakeRequestSchema } from "../../../lib/intake";

export async function POST(request: Request) {
  const input = intakeRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return Response.json({
      ok: false,
      message: `Enter a description of up to ${MAX_DESCRIPTION_LENGTH.toLocaleString("en-US")} characters or use the manual form below.`,
    }, { status: 400 });
  }

  const key = process.env.GROQ_API_KEY;
  if (!key) return Response.json({ ok: false, message: INTAKE_FALLBACK }, { status: 503 });

  const quota = await consumeQuota("intake", request.headers);
  if (quota === "rate_limit") {
    return Response.json({ ok: false, message: "Too many AI requests. Use the manual form or try again in 10 minutes." }, { status: 429 });
  }
  if (quota === "daily_limit") {
    return Response.json({ ok: false, message: "The daily AI budget has been reached. Use the manual form below." }, { status: 429 });
  }
  if (quota !== "allowed") return Response.json({ ok: false, message: INTAKE_FALLBACK }, { status: 503 });

  const result = await extractWorkload(input.data.description, key);
  return Response.json(result, { status: result.ok ? 200 : 503 });
}
