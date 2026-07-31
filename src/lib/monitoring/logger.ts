/**
 * Hand-rolled structured logger.
 *
 * JSON-lines to stdout (debug/info/warn) and stderr (error) by default.
 * `LOG_LEVEL` filters by severity; `LOG_FORMAT=pretty` switches to a
 * human-readable line for local development.
 *
 * Writes go through `console` (not `process.stdout`/`process.stderr`) because
 * this module is reachable from `instrumentation.onRequestError`, which runs in
 * the Edge runtime for edge requests — Node's process streams do not exist
 * there, and their presence also trips Next's Edge bundler. In Node,
 * `console.log`/`console.error` write to the same stdout/stderr sinks.
 *
 * This is intentionally NOT pino — the interface is the seam. If a real
 * logging library is needed later, only this file changes.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const VALID_LEVELS = new Set(["debug", "info", "warn", "error"]);

function resolveLevel(raw: string | undefined): LogLevel {
  const level = (raw ?? "info").toLowerCase();
  return VALID_LEVELS.has(level) ? (level as LogLevel) : "info";
}

function isPretty(): boolean {
  return (process.env.LOG_FORMAT ?? "json").toLowerCase() === "pretty";
}

export interface LogContext {
  requestId?: string;
  [key: string]: unknown;
}

export interface Logger {
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, context?: LogContext): void;
  /** A logger with the given context pre-merged (e.g. per-request requestId). */
  child(context: LogContext): Logger;
}

class JsonLogger implements Logger {
  private readonly level: LogLevel;
  private readonly pretty: boolean;

  constructor(private readonly baseContext: LogContext = {}) {
    this.level = resolveLevel(process.env.LOG_LEVEL);
    this.pretty = isPretty();
  }

  child(context: LogContext): Logger {
    return new JsonLogger({ ...this.baseContext, ...context });
  }

  private format(entry: Record<string, unknown>): string {
    if (!this.pretty) return JSON.stringify(entry);
    const { time, level: lvl, message: msg, ...rest } = entry;
    const extra = Object.keys(rest).length ? ` ${JSON.stringify(rest)}` : "";
    return `${time} ${String(lvl).toUpperCase().padEnd(5)} ${msg}${extra}`;
  }

  private write(level: LogLevel, message: string, context?: LogContext): void {
    if (LEVEL_ORDER[level] < LEVEL_ORDER[this.level]) return;

    const entry = {
      time: new Date().toISOString(),
      level,
      message,
      ...this.baseContext,
      ...context,
    };

    const line = this.format(entry);
    // The "%s" placeholder forces Node to treat `line` as a plain argument, so
    // a message that itself contains "%s" (a stack trace, user text, ...) can
    // never be re-interpreted as a format string.
    if (level === "error") {
      console.error("%s", line);
    } else {
      console.log("%s", line);
    }
  }

  debug(message: string, context?: LogContext): void {
    this.write("debug", message, context);
  }

  info(message: string, context?: LogContext): void {
    this.write("info", message, context);
  }

  warn(message: string, context?: LogContext): void {
    this.write("warn", message, context);
  }

  error(message: string, context?: LogContext): void {
    this.write("error", message, context);
  }
}

/** Application-wide logger singleton. */
export const logger: Logger = new JsonLogger();
