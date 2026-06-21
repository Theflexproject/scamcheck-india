/**
 * Liveness probe. Returns 200 + a small JSON payload. No DB or external calls,
 * so it stays green even before Supabase credentials are wired up.
 */

// Never cache a health check.
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({
    status: "ok",
    service: "scamcheck-india",
    timestamp: new Date().toISOString(),
  });
}
