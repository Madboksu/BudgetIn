export const MULTI_SCREEN_CHANNEL = "budgetin:multi-screen";
export const SCREEN_MODE_QUERY_PARAM = "screenMode";
export const SCREEN_SESSION_QUERY_PARAM = "screenSession";

export type ScreenMode = "single" | "duplicate" | "extended";
export type ActiveScreenMode = Exclude<ScreenMode, "single">;
export type ScreenRole = "primary" | "secondary";

export interface ScreenBounds {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export type MultiScreenMessage =
  | {
      readonly type: "PING";
      readonly senderId: string;
      readonly sessionId: string;
    }
  | {
      readonly type: "PONG";
      readonly senderId: string;
      readonly sessionId: string;
      readonly mode: ActiveScreenMode;
      readonly role: ScreenRole;
      readonly path: string;
    }
  | {
      readonly type: "NAVIGATE";
      readonly senderId: string;
      readonly sessionId: string;
      readonly path: string;
      readonly force?: boolean;
    }
  | {
      readonly type: "SCROLL";
      readonly senderId: string;
      readonly sessionId: string;
      readonly scrollRatio: number;
    }
  | {
      readonly type: "MODE_CHANGE";
      readonly senderId: string;
      readonly sessionId: string;
      readonly mode: ActiveScreenMode;
      readonly path?: string;
    }
  | {
      readonly type: "CLOSE";
      readonly senderId: string;
      readonly sessionId: string;
    };

export interface ParsedScreenQuery {
  readonly mode: ActiveScreenMode | null;
  readonly sessionId: string | null;
}

export function isActiveScreenMode(value: string | null): value is ActiveScreenMode {
  return value === "duplicate" || value === "extended";
}

export function parseScreenQuery(search: string): ParsedScreenQuery {
  const params = new URLSearchParams(search);
  const rawMode = params.get(SCREEN_MODE_QUERY_PARAM);
  const rawSession = params.get(SCREEN_SESSION_QUERY_PARAM);

  return {
    mode: isActiveScreenMode(rawMode) ? rawMode : null,
    sessionId: rawSession && rawSession.trim().length > 0 ? rawSession.trim() : null,
  };
}

export function stripScreenQueryParams(pathWithQuery: string): string {
  const [pathname, rawQuery = ""] = pathWithQuery.split("?");
  if (!rawQuery) {
    return pathname || "/";
  }

  const params = new URLSearchParams(rawQuery);
  params.delete(SCREEN_MODE_QUERY_PARAM);
  params.delete(SCREEN_SESSION_QUERY_PARAM);

  const remaining = params.toString();
  return remaining ? `${pathname || "/"}?${remaining}` : pathname || "/";
}

export function buildSecondaryScreenUrl(
  targetPath: string,
  mode: ActiveScreenMode,
  sessionId: string,
): string {
  const cleanPath = stripScreenQueryParams(targetPath);
  const [pathname, rawQuery = ""] = cleanPath.split("?");
  const params = new URLSearchParams(rawQuery);

  params.set(SCREEN_MODE_QUERY_PARAM, mode);
  params.set(SCREEN_SESSION_QUERY_PARAM, sessionId);

  return `${pathname || "/"}?${params.toString()}`;
}

export function getExtendedScreenDefaultPath(currentPath: string): string {
  const cleanPath = stripScreenQueryParams(currentPath);
  const pathname = cleanPath.split("?")[0] || "/";

  if (pathname.startsWith("/ingredient-prices")) {
    return "/recipes";
  }

  return "/ingredient-prices";
}

export function buildWindowFeatures(
  mode: ActiveScreenMode,
  bounds?: ScreenBounds,
): string {
  const width = bounds ? Math.max(800, Math.round(bounds.width)) : mode === "extended" ? 1180 : 1080;
  const height = bounds ? Math.max(600, Math.round(bounds.height)) : 820;
  const left = bounds ? Math.round(bounds.left) : mode === "extended" ? 120 : 60;
  const top = bounds ? Math.round(bounds.top) : 60;

  return `popup=no,noopener=no,width=${width},height=${height},left=${left},top=${top}`;
}

export function isSyncableMessage(
  data: unknown,
  currentSessionId: string,
  currentWindowId: string,
): data is MultiScreenMessage {
  if (!data || typeof data !== "object") {
    return false;
  }

  const candidate = data as Record<string, unknown>;
  if (
    typeof candidate.type !== "string" ||
    typeof candidate.senderId !== "string" ||
    typeof candidate.sessionId !== "string"
  ) {
    return false;
  }

  if (candidate.senderId === currentWindowId) {
    return false;
  }

  return candidate.sessionId === currentSessionId;
}

export function generateScreenId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }

  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}
