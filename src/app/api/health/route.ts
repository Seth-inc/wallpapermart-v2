import { runHealthChecks } from "@/lib/monitoring/health";

export const dynamic = "force-dynamic";

/**
 * Liveness + readiness endpoint.
 * 200 when the app is serving (ok or degraded); 503 when a hard dependency
 * (db, storage, config) is failing. `?deep=1` is accepted now and activates
 * live AI-provider probes once Module D wires provider `healthCheck()`.
 */
export async function GET(request: Request) {
  const requestId = request.headers.get("x-request-id") ?? undefined;
  const url = new URL(request.url);
  const deep = url.searchParams.get("deep") === "1" || url.searchParams.get("deep") === "true";

  const report = await runHealthChecks({ deep });
  const healthy = report.status === "ok" || report.status === "degraded";

  return Response.json({ ...report, requestId }, { status: healthy ? 200 : 503 });
}
