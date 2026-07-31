/**
 * Request-timing helper.
 *
 * Wraps a route handler's lifecycle and logs the duration after the response
 * has been flushed, via Next.js `after()` — so timing never delays the reply.
 *
 * Usage (in a dynamic route handler):
 *   const timing = logAfterRequest({ route: "/api/wallpapers", requestId });
 *   try { ...; timing.success(); return response; }
 *   catch (error) { timing.failure(500); ... }
 */
import { after } from "next/server";
import { logger } from "./logger";

export interface TimingOptions {
  route: string;
  requestId?: string;
}

export interface RequestTiming {
  success(status?: number): void;
  failure(status?: number): void;
}

export function logAfterRequest({ route, requestId }: TimingOptions): RequestTiming {
  const startedAt = Date.now();

  return {
    success(status = 200) {
      after(() => {
        logger.info("request_completed", {
          route,
          requestId,
          status,
          durationMs: Date.now() - startedAt,
        });
      });
    },

    failure(status = 500) {
      after(() => {
        logger.error("request_failed", {
          route,
          requestId,
          status,
          durationMs: Date.now() - startedAt,
        });
      });
    },
  };
}
