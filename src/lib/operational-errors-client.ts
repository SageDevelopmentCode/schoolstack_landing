import { isBenignClientNetworkError } from "@/lib/client-network-errors";

export type ClientOperationalErrorPayload = {
  organizationId: string;
  operation: string;
  error: string;
  code?: string;
  details?: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  notify?: boolean;
};

type SupabaseErrorShape = {
  message?: unknown;
  details?: unknown;
  hint?: unknown;
  code?: unknown;
};

function stringField(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

export function parseOperationalError(err: unknown): {
  message: string;
  code?: string;
  details?: string;
} {
  if (err && typeof err === "object") {
    const error = err as SupabaseErrorShape;
    const message = stringField(error.message);
    const details = stringField(error.details);
    const hint = stringField(error.hint);
    const code = stringField(error.code);
    const parts = [message, details, hint].filter(
      (part): part is string => Boolean(part),
    );
    if (parts.length > 0) {
      return {
        message: parts.join(" — "),
        code,
        details,
      };
    }
  }

  if (err instanceof Error && err.message) {
    return { message: err.message };
  }

  if (typeof err === "string" && err.trim()) {
    return { message: err.trim() };
  }

  if (err && typeof err === "object") {
    try {
      return { message: JSON.stringify(err) };
    } catch {
      return { message: "Unknown error" };
    }
  }

  return { message: "Unknown error" };
}

export function isUnexpectedOperationalError(err: unknown): boolean {
  if (err instanceof Error) {
    return true;
  }

  if (err && typeof err === "object") {
    const error = err as SupabaseErrorShape;
    if (stringField(error.code) || stringField(error.details) || stringField(error.hint)) {
      return true;
    }
    if (stringField(error.message)) {
      return true;
    }
  }

  return false;
}

/**
 * The marketing demos' organization (`DEMO_PORTAL_ORG_ID` in data/school-demos). Errors there
 * come from preview pages that should never reach the API, so they are not reported.
 */
export const DEMO_PREVIEW_ORGANIZATION_ID = "demo-org";

export async function reportClientOperationalError(
  payload: ClientOperationalErrorPayload,
): Promise<void> {
  if (payload.organizationId === DEMO_PREVIEW_ORGANIZATION_ID) return;
  try {
    await fetch("/api/school-admin/operational-errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (reportError) {
    console.error("[operational-errors] client report failed:", reportError);
  }
}

export async function reportPublicApplyOperationalError(
  payload: ClientOperationalErrorPayload,
): Promise<void> {
  try {
    await fetch("/api/admissions/operational-errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (reportError) {
    console.error("[operational-errors] public apply report failed:", reportError);
  }
}

export function shouldReportApplyClientError(
  err: unknown,
  responseStatus?: number,
): boolean {
  return shouldReportPortalClientError(err, responseStatus);
}

export function reportApplyOperationalError(
  organizationId: string | undefined,
  operation: string,
  err: unknown,
  options?: {
    responseStatus?: number;
    entityType?: string;
    entityId?: string;
  },
): void {
  if (!organizationId || !shouldReportApplyClientError(err, options?.responseStatus)) {
    return;
  }

  const parsed = parseOperationalError(err);
  void reportPublicApplyOperationalError({
    organizationId,
    operation,
    error: parsed.message,
    code: parsed.code,
    details: parsed.details,
    entityType: options?.entityType,
    entityId: options?.entityId,
    notify: true,
  });
}

export function shouldReportPortalClientError(
  err: unknown,
  responseStatus?: number,
): boolean {
  if (responseStatus !== undefined && responseStatus >= 400 && responseStatus < 500) {
    return false;
  }

  if (err instanceof DOMException && err.name === "AbortError") {
    return false;
  }

  if (isBenignClientNetworkError(err)) {
    return false;
  }

  return isUnexpectedOperationalError(err);
}

async function postOperationalError(
  endpoint: string,
  payload: ClientOperationalErrorPayload,
  logLabel: string,
): Promise<void> {
  try {
    await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (reportError) {
    console.error(`[operational-errors] ${logLabel} report failed:`, reportError);
  }
}

export async function reportParentPortalOperationalError(
  payload: ClientOperationalErrorPayload,
): Promise<void> {
  await postOperationalError(
    "/api/parent-portal/operational-errors",
    payload,
    "parent portal",
  );
}

export async function reportTeacherPortalOperationalError(
  payload: ClientOperationalErrorPayload,
): Promise<void> {
  await postOperationalError(
    "/api/teacher-portal/operational-errors",
    payload,
    "teacher portal",
  );
}
