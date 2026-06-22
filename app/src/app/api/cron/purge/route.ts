/**
 * Retention purge — scheduled job (Vercel Cron → see app/../vercel.json).
 *
 * Protected by CRON_SECRET (Vercel sends `Authorization: Bearer <CRON_SECRET>`).
 * GET with ?dry=1 previews counts without deleting. POST runs the purge.
 */
import { runRetention, retentionPreview } from "@/lib/retention";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // fail closed
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  const result = await runRetention();
  console.info("[cron] retention purge:", result);
  return Response.json({ ok: true, ...result });
}

export async function GET(req: Request) {
  if (!authorized(req)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  // Vercel Cron uses GET; run the real purge unless a dry-run is requested.
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const result = dry ? await retentionPreview() : await runRetention();
  return Response.json({ ok: true, dryRun: dry, ...result });
}
