/**
 * Hand-rolled structured logger.
 *
 * JSON-lines to stdout (info/debug) and stderr (warn/error) by default.
 * `LOG_LEVEL` filters by severity; `LOG_FORMAT=pretty` switches to a
 * human-readable line for local development.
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

  private write(level: LogLevel, message: string, context?: LogContext): void {
    if (LEVEL_ORDER[level] < LEVEL_ORDER[this.level]) return;

    const entry = {
      time: new Date().toISOString(),
      level,
      message,
      ...this.baseContext,
      ...context,
    };

    const stream = level === "error" ? process.stderr : process.stdout;
    if (this.pretty) {
      const { time, level: lvl, message: msg, ...rest } = entry as Record<string, unknown>;
      const extra = Object.keys(rest).length ? ` ${JSON.stringify(rest)}` : "";
      stream.write(`${time} ${String(lvl).toUpperCase().padEnd(5)} ${msg}${extra}\n`);
    } else {
      stream.write(`${JSON.stringify(entry)}\n`);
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
