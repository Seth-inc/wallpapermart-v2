import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config";
import { getSession } from "@/lib/session";
import { monitoring } from "@/lib/monitoring";
import { memoryIncrement } from "./memory";
import { dbIncrement } from "./db";
import {
  RATE_LIMIT_RULES,
  type RateLimitRule,
  type RateLimitRuleName,
} from "./rules";

/** Next.js route-handler context (loose so plain handlers can be wrapped). */
export type RouteContext = {
  params: Promise<Record<string, string | string[]>>;
};

export interface RateLimitResult {
  limited: boolean;
  /** Seconds until the current window rolls over (for Retry-After). */
  retryAfterSeconds: number;
}

/** Best-effort client IP resolution (honors `x-forwarded-for` from proxies). */
export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim();
  return ip || "127.0.0.1";
}

function identityKey(rule: string, ip: string, userId: number | null): string {
  return userId !== null ? `rl:${rule}:user:${userId}` : `rl:${rule}:${ip}`;
}

/**
 * Check a single rule for a key using the hybrid strategy:
 *  1. In-memory fast path — reject immediately when over limit (no DB hit).
 *  2. DB backstop — authoritative count shared across instances.
 *
 * The DB lookup fails open: if the database is unreachable the request is
 * allowed through and will fail downstream anyway. A rate-limit lookup should
 * never turn into a 500 for the whole site.
 */
export async function checkRateLimit(
  name: RateLimitRuleName,
  key: string,
): Promise<RateLimitResult> {
  const rule: RateLimitRule = RATE_LIMIT_RULES[name];
  const { memoryEnabled, dbEnabled } = getConfig().rateLimit;

  if (memoryEnabled && !rule.dbOnly) {
    if (!memoryIncrement(key, rule.max, rule.windowSeconds)) {
      return { limited: true, retryAfterSeconds: rule.windowSeconds };
    }
  }

  if (dbEnabled && !rule.memoryOnly) {
    try {
      if (!(await dbIncrement(key, rule.max, rule.windowSeconds))) {
        return { limited: true, retryAfterSeconds: rule.windowSeconds };
      }
    } catch (error) {
      monitoring.reportError(error, { route: "RateLimitService.checkRateLimit", key });
    }
  }

  return { limited: false, retryAfterSeconds: 0 };
}

/**
 * Wrap a route handler with a rate-limit rule.
 *
 * Identity is the session user id when logged in, otherwise the client IP.
 * Returns 429 + `Retry-After` when the limit is exceeded. Works with Next.js
 * route handlers that take either just the request or `(req, ctx)`.
 */
export function withRateLimit<Ctx extends RouteContext = RouteContext>(
  name: RateLimitRuleName,
  handler: (req: NextRequest, ctx: Ctx) => Promise<NextResponse> | NextResponse,
) {
  return async (req: NextRequest, ctx: Ctx): Promise<NextResponse> => {
    const session = await getSession().catch(() => null);
    const key = identityKey(name, getClientIp(req), session?.id ?? null);

    const result = await checkRateLimit(name, key);
    if (result.limited) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.max(1, Math.ceil(result.retryAfterSeconds))),
          },
        },
      );
    }

    return handler(req, ctx);
  };
}
