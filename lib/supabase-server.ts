type RestOptions = { method?: "POST" | "PATCH"; body?: unknown };

export async function supabaseRest(path: string, options: RestOptions = {}): Promise<unknown> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Storage is not configured.");

  const response = await fetch(new URL(`/rest/v1/${path}`, url), {
    method: options.method ?? "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  if (!response.ok) throw new Error(`Storage request failed (${response.status}).`);

  const text = await response.text();
  return text ? JSON.parse(text) as unknown : null;
}
