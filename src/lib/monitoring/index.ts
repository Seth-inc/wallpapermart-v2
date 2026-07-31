/**
 * Monitoring facade — error reporting + capture points.
 *
 * `ERROR_REPORTER` env selects the backend:
 *   - `"console"` (default) → structured logs via the logger.
 *   - `"sentry"`            → SentryReporter stub. Sentry is NOT installed yet;
 *                             the stub preserves the exact interface and logs
 *                             through console so nothing is lost. Adding Sentry
 *                             later means implementing reportError/captureMessage
 *                             with @sentry/nextjs — no call sites change.
 */
import { logger } from "./logger";

export interface ReportContext {
  route?: string;
  requestId?: string;
  [key: string]: unknown;
}

export interface ErrorReporter {
  reportError(error: unknown, context?: ReportContext): void;
  captureMessage(message: string, context?: ReportContext): void;
  setUser(user?: { id: string; email?: string }): void;
}

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

class ConsoleErrorReporter implements ErrorReporter {
  reportError(error: unknown, context?: ReportContext): void {
    const stack = error instanceof Error ? error.stack : undefined;
    logger.error(toMessage(error), { ...context, stack });
  }

  captureMessage(message: string, context?: ReportContext): void {
    logger.warn(message, context);
  }

  setUser(): void {
    // Console reporter has no user concept.
  }
}

/**
 * Sentry-ready stub. Wiring the real SDK (Phase 5 / on request) means:
 *   import * as Sentry from "@sentry/nextjs";
 *   Sentry.captureException(error, { extra: context });
 * No other module changes required.
 */
class SentryReporter implements ErrorReporter {
  reportError(error: unknown, context?: ReportContext): void {
    logger.error(toMessage(error), { ...context, reporter: "sentry-stub" });
  }

  captureMessage(message: string, context?: ReportContext): void {
    logger.warn(message, { ...context, reporter: "sentry-stub" });
  }

  setUser(user?: { id: string; email?: string }): void {
    logger.debug("sentry setUser", { user });
  }
}

function createReporter(): ErrorReporter {
  const kind = (process.env.ERROR_REPORTER ?? "console").toLowerCase();
  return kind === "sentry" ? new SentryReporter() : new ConsoleErrorReporter();
}

const reporter = createReporter();

export const monitoring = {
  /** Report a handled or unhandled error with routing context. */
  reportError(error: unknown, context?: ReportContext): void {
    reporter.reportError(error, context);
  },

  /** Record a non-fatal message worth capturing (deprecations, anomalies). */
  captureMessage(message: string, context?: ReportContext): void {
    reporter.captureMessage(message, context);
  },

  /** Attach the current user to the active error-reporting context. */
  setUser(user?: { id: string; email?: string }): void {
    reporter.setUser(user);
  },
};
