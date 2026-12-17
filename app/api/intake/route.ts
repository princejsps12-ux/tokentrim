import { MAX_DESCRIPTION_LENGTH } from "../../../lib/intake-copy";
import { extractWorkload, intakeRequestSchema } from "../../../lib/intake";

export async function POST(request: Request) {
  const input = intakeRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return Response.json({
      ok: false,
      message: `Enter a description of up to ${MAX_DESCRIPTION_LENGTH.toLocaleString("en-US")} characters or use the manual form below.`,
    }, { status: 400 });
  }

  const result = await extractWorkload(input.data.description, process.env.GROQ_API_KEY);
  return Response.json(result, { status: result.ok ? 200 : 503 });
}
