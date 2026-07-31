/**
 * Next.js instrumentation hooks.
 *
 * register(): validates configuration at server startup (node runtime only,
 * skipped during `next build`). Errors are logged loudly; /api/health reports
 * them with a 503 so deployment health checks fail fast.
 *
 * onRequestError(): funnels unhandled route/render errors into the monitoring
 * facade (console today; Sentry later without changing this file).
 */

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const { validateConfig } = await import("./lib/config");
  const { logger } = await import("./lib/monitoring/logger");
  const { errors, warnings } = validateConfig();

  for (const warning of warnings) {
    logger.warn(`config_warning: ${warning}`);
  }
  for (const error of errors) {
    logger.error(`config_error: ${error}`);
  }
  if (errors.length > 0) {
    logger.error(
      `invalid configuration (${errors.length} error(s)); /api/health will report 503 until fixed`,
    );
  }
}

interface RequestErrorInfo {
  path: string;
  method: string;
  headers: Headers;
  url: string;
}

export async function onRequestError(error: unknown, request: RequestErrorInfo): Promise<void> {
  const { monitoring } = await import("./lib/monitoring");
  monitoring.reportError(error, {
    route: request.path,
    method: request.method,
    url: request.url,
    requestId: request.headers.get("x-request-id") ?? undefined,
  });
}
