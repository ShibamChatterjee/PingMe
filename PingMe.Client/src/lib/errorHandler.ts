export type NotificationSeverity = "error" | "warning" | "info" | "success";

export interface AppNotification {
  id: string;
  message: string;
  severity: NotificationSeverity;
  badgeLabel: string;
  createdAt: number;
}

export class AppError extends Error {
  status?: number;
  technicalDetail?: string;
  reported: boolean;

  constructor(
    userMessage: string,
    opts?: { status?: number; technicalDetail?: string; reported?: boolean },
  ) {
    super(userMessage);
    this.name = "AppError";
    this.status = opts?.status;
    this.technicalDetail = opts?.technicalDetail;
    this.reported = opts?.reported ?? false;
  }
}

const TECHNICAL_PATTERNS: RegExp[] = [
  /^api\s+\d{3}/i,
  /\b400\b|\b401\b|\b403\b|\b404\b|\b405\b|\b408\b|\b409\b|\b413\b|\b415\b|\b422\b|\b429\b|\b500\b|\b502\b|\b503\b|\b504\b/,
  /bad request/i,
  /not found/i,
  /internal server error/i,
  /service unavailable/i,
  /bad gateway/i,
  /gateway timeout/i,
  /method not allowed/i,
  /unsupported media type/i,
  /failed to fetch/i,
  /networkerror/i,
  /load failed/i,
  /unexpected token/i,
  /unexpected end of json/i,
  /syntaxerror/i,
  /typeerror/i,
  /referenceerror/i,
  /econnrefused/i,
  /etimedout/i,
  /<!doctype|<html/i,
  /^\s*[\{\[]/,
  /one or more validation errors occurred/i,
  /stacktrace|exception|at\s+\w+\./i,
];

const DEFAULT_FALLBACK = "Something went wrong. Please try again.";

export function mapStatusToFriendlyMessage(status?: number): string {
  switch (status) {
    case 400:
    case 422:
      return "Please check the information you entered and try again.";
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "You don't have permission to perform this action.";
    case 404:
      return "The requested item could not be found.";
    case 408:
    case 504:
      return "The request took too long. Please try again.";
    case 409:
      return "This action conflicts with existing data. Please refresh and try again.";
    case 413:
      return "The selected file is too large. Please choose a smaller file.";
    case 429:
      return "Too many requests right now. Please wait a moment and try again.";
    default:
      if (status && status >= 500) {
        return "We're having trouble on our end right now. Please try again shortly.";
      }
      if (status === 0) {
        return "Unable to connect. Please check your internet connection.";
      }
      return DEFAULT_FALLBACK;
  }
}

/**
 * Checks whether a server-supplied message is safe & clear enough for end users,
 * stripping raw HTTP status text, JSON payloads, HTML pages, and stack traces.
 */
function isHumanReadableMessage(msg: string): boolean {
  const trimmed = msg.trim();
  if (!trimmed || trimmed.length > 180) return false;
  return !TECHNICAL_PATTERNS.some((re) => re.test(trimmed));
}

/**
 * Converts any thrown value into a clean, non-technical user message.
 */
export function sanitizeErrorMessage(err: unknown, fallback = DEFAULT_FALLBACK): string {
  if (err instanceof AppError) {
    return err.message || fallback;
  }

  const raw =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : "";

  if (!raw) return fallback;

  if (/failed to fetch|networkerror|load failed|network request failed/i.test(raw)) {
    return "Unable to connect. Please check your internet connection.";
  }

  if (/\b401\b|unauthorized|session expired/i.test(raw)) {
    return "Your session has expired. Please sign in again.";
  }

  if (/\b403\b|forbidden/i.test(raw)) {
    return "You don't have permission to perform this action.";
  }

  if (/\b404\b|not found/i.test(raw)) {
    return "The requested item could not be found.";
  }

  if (/\b400\b|bad request/i.test(raw)) {
    return "Please check the information you entered and try again.";
  }

  if (/\b50\d\b|internal server error|bad gateway|service unavailable/i.test(raw)) {
    return "We're having trouble on our end right now. Please try again shortly.";
  }

  return isHumanReadableMessage(raw) ? raw.trim() : fallback;
}

/**
 * Parses an HTTP response body into an AppError with a clean user-facing message
 * while keeping raw status/payload details in `technicalDetail` for console logs only.
 */
export function createApiError(
  status: number,
  rawBody: string,
  statusText?: string,
): AppError {
  let extracted = "";

  if (rawBody) {
    try {
      const parsed = JSON.parse(rawBody);
      if (typeof parsed?.message === "string") {
        extracted = parsed.message;
      } else if (typeof parsed?.error === "string") {
        extracted = parsed.error;
      } else if (typeof parsed?.detail === "string") {
        extracted = parsed.detail;
      } else if (parsed?.errors && typeof parsed.errors === "object") {
        const firstList = Object.values(parsed.errors).find(
          (v) => Array.isArray(v) && v.length > 0,
        ) as string[] | undefined;
        if (firstList?.[0]) extracted = firstList[0];
      } else if (typeof parsed?.title === "string") {
        extracted = parsed.title;
      }
    } catch {
      extracted = rawBody;
    }
  }

  const userMessage = isHumanReadableMessage(extracted)
    ? extracted.trim()
    : mapStatusToFriendlyMessage(status);

  const technicalDetail = `HTTP ${status}${statusText ? ` (${statusText})` : ""}: ${rawBody || "empty response"}`;

  return new AppError(userMessage, { status, technicalDetail });
}

// ── Centralized Notification & Error Event Bus ────────────────────────────────

type Listener = (n: AppNotification) => void;
const listeners = new Set<Listener>();
const recentDedupe = new Map<string, number>();

const DEFAULT_BADGE: Record<NotificationSeverity, string> = {
  error: "Error",
  warning: "Warning",
  info: "Notice",
  success: "Success",
};

export function subscribeNotifications(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyToast(
  message: string,
  severity: NotificationSeverity = "info",
  badgeLabel?: string,
) {
  const clean = message.trim();
  if (!clean) return;

  const now = Date.now();
  const dedupeKey = `${severity}:${clean}`;
  const prev = recentDedupe.get(dedupeKey);
  if (prev && now - prev < 2500) return;
  recentDedupe.set(dedupeKey, now);

  // Prune old dedupe entries occasionally
  if (recentDedupe.size > 40) {
    for (const [k, t] of recentDedupe.entries()) {
      if (now - t > 10_000) recentDedupe.delete(k);
    }
  }

  const item: AppNotification = {
    id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
    message: clean,
    severity,
    badgeLabel: badgeLabel || DEFAULT_BADGE[severity],
    createdAt: now,
  };

  listeners.forEach((l) => l(item));
}

/**
 * Central error reporter: logs technical info to console and emits a clean,
 * non-technical toast/badge once per error.
 */
export function notifyError(
  err: unknown,
  fallback = DEFAULT_FALLBACK,
  options?: { silent?: boolean; force?: boolean },
): string {
  const message = sanitizeErrorMessage(err, fallback);

  if (err instanceof AppError) {
    if (err.technicalDetail) {
      console.error(`[PingMe] ${err.technicalDetail}`);
    }
    if (options?.silent || (err.reported && !options?.force)) {
      return message;
    }
    err.reported = true;
  } else if (err) {
    console.error("[PingMe Error]", err);
  }

  if (!options?.silent) {
    notifyToast(message, "error", "Error");
  }

  return message;
}

let globalHandlersInstalled = false;

/**
 * Installs window-level listeners for uncaught errors and rejected promises
 * so unexpected failures route to the centralized error toast/badge cleanly.
 */
export function installGlobalErrorHandlers() {
  if (globalHandlersInstalled || typeof window === "undefined") return;
  globalHandlersInstalled = true;

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    if (reason instanceof AppError && reason.reported) return;
    // Ignore benign browser abort/resize errors
    const raw = reason instanceof Error ? reason.message : String(reason || "");
    if (/AbortError|ResizeObserver loop/i.test(raw)) return;
    notifyError(reason, DEFAULT_FALLBACK);
  });

  window.addEventListener("error", (event) => {
    const raw = event.message || "";
    if (/ResizeObserver loop|Script error/i.test(raw)) return;
    notifyError(event.error || raw, DEFAULT_FALLBACK);
  });
}

