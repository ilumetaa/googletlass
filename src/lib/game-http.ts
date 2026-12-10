export const NO_STORE = { "Cache-Control": "no-store" };

/** The game posts JSON as text/plain (no CORS preflight, works with sendBeacon), so parse the raw body. */
export async function readJson(req: Request, maxBytes = 1_500_000): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (text.length > maxBytes) return null;
    const v = JSON.parse(text || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function json(body: unknown, init: { status?: number; cookie?: string | null } = {}): Response {
  const headers = new Headers(NO_STORE);
  headers.set("Content-Type", "application/json");
  if (init.cookie) headers.append("Set-Cookie", init.cookie);
  return new Response(JSON.stringify(body), { status: init.status ?? 200, headers });
}

export const str = (v: unknown, max = 200): string => (typeof v === "string" ? v.slice(0, max) : "");
