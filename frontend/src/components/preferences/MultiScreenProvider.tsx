"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  MULTI_SCREEN_CHANNEL,
  buildSecondaryScreenUrl,
  buildWindowFeatures,
  generateScreenId,
  getExtendedScreenDefaultPath,
  isSyncableMessage,
  parseScreenQuery,
  stripScreenQueryParams,
  type ActiveScreenMode,
  type MultiScreenMessage,
  type ScreenBounds,
  type ScreenMode,
  type ScreenRole,
} from "@/lib/multi-screen";
import { useLocale } from "./LocaleProvider";

interface MultiScreenContextValue {
  readonly mode: ScreenMode;
  readonly role: ScreenRole;
  readonly sessionId: string;
  readonly isConnected: boolean;
  readonly secondaryPath: string | null;
  readonly popupBlocked: boolean;
  readonly openDuplicateScreen: () => void;
  readonly openExtendedScreen: (targetPath?: string) => void;
  readonly switchMode: (nextMode: ActiveScreenMode) => void;
  readonly sendRouteToSecondary: (targetPath: string) => void;
  readonly disconnectScreen: () => void;
}

const MultiScreenContext = createContext<MultiScreenContextValue | null>(null);

interface ScreenDetailLike {
  readonly isPrimary?: boolean;
  readonly availLeft: number;
  readonly availTop: number;
  readonly availWidth: number;
  readonly availHeight: number;
}

interface WindowWithScreenDetails extends Window {
  getScreenDetails?: () => Promise<{ screens: readonly ScreenDetailLike[] }>;
}

async function detectSecondaryMonitorBounds(): Promise<ScreenBounds | undefined> {
  if (typeof window === "undefined") {
    return undefined;
  }

  const win = window as WindowWithScreenDetails;
  if (typeof win.getScreenDetails !== "function") {
    return undefined;
  }

  try {
    const details = await win.getScreenDetails();
    const secondary = details.screens.find((screen) => !screen.isPrimary);
    if (!secondary) {
      return undefined;
    }

    return {
      left: secondary.availLeft,
      top: secondary.availTop,
      width: secondary.availWidth,
      height: secondary.availHeight,
    };
  } catch {
    return undefined;
  }
}

function getCurrentCleanPath(pathname: string): string {
  if (typeof window === "undefined") {
    return pathname || "/";
  }

  const fullPath = `${pathname || "/"}${window.location.search || ""}`;
  return stripScreenQueryParams(fullPath);
}

function subscribeLocationSearch(): () => void {
  return () => {};
}

function getClientSearchSnapshot(): string {
  return window.location.search;
}

function getServerSearchSnapshot(): string {
  return "";
}

export function MultiScreenProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLocale();

  // Defer random ID generation to client effects/handlers (Next.js 16 cacheComponents safe)
  const windowIdRef = useRef<string>("");
  const getWindowId = useCallback((): string => {
    if (!windowIdRef.current) {
      windowIdRef.current = generateScreenId("win");
    }
    return windowIdRef.current;
  }, []);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const secondaryWindowRef = useRef<Window | null>(null);
  const isApplyingRemoteScrollRef = useRef(false);

  const initialSearch = useSyncExternalStore(
    subscribeLocationSearch,
    getClientSearchSnapshot,
    getServerSearchSnapshot,
  );
  const initialQuery = useMemo(
    () => parseScreenQuery(initialSearch),
    [initialSearch],
  );
  const isInitialSecondary = Boolean(
    initialQuery.mode && initialQuery.sessionId,
  );

  const [roleOverride, setRoleOverride] = useState<ScreenRole | null>(null);
  const [modeOverride, setModeOverride] = useState<ScreenMode | null>(null);
  const [sessionIdOverride, setSessionIdOverride] = useState<string | null>(
    null,
  );
  const [connectedOverride, setConnectedOverride] = useState<boolean | null>(
    null,
  );
  const [extendedSecondaryPath, setExtendedSecondaryPath] = useState<
    string | null
  >(null);
  const [popupBlocked, setPopupBlocked] = useState(false);

  const role: ScreenRole =
    roleOverride ?? (isInitialSecondary ? "secondary" : "primary");
  const mode: ScreenMode =
    modeOverride ?? (isInitialSecondary && initialQuery.mode ? initialQuery.mode : "single");
  const sessionId: string =
    sessionIdOverride ?? (isInitialSecondary && initialQuery.sessionId ? initialQuery.sessionId : "");
  const isConnected: boolean = connectedOverride ?? isInitialSecondary;

  const secondaryPath = useMemo(() => {
    if (role === "primary" && mode === "duplicate" && isConnected) {
      return getCurrentCleanPath(pathname);
    }
    return extendedSecondaryPath;
  }, [extendedSecondaryPath, isConnected, mode, pathname, role]);

  const setRole = useCallback((next: ScreenRole) => setRoleOverride(next), []);
  const setMode = useCallback((next: ScreenMode) => setModeOverride(next), []);
  const setIsConnected = useCallback(
    (next: boolean) => setConnectedOverride(next),
    [],
  );
  const setSecondaryPath = useCallback(
    (next: string | null) => setExtendedSecondaryPath(next),
    [],
  );

  const postMessage = useCallback((message: MultiScreenMessage) => {
    if (!channelRef.current) {
      return;
    }

    try {
      channelRef.current.postMessage(message);
    } catch {
      // Ignore closed channel errors
    }
  }, []);

  // Setup BroadcastChannel listener
  useEffect(() => {
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
      return;
    }

    const channel = new BroadcastChannel(MULTI_SCREEN_CHANNEL);
    channelRef.current = channel;

    const handleMessage = (event: MessageEvent<unknown>) => {
      const currentWindowId = getWindowId();
      if (!sessionId || !isSyncableMessage(event.data, sessionId, currentWindowId)) {
        return;
      }

      const msg = event.data;

      switch (msg.type) {
        case "PING": {
          if (mode !== "single") {
            postMessage({
              type: "PONG",
              senderId: currentWindowId,
              sessionId,
              mode,
              role,
              path: getCurrentCleanPath(pathname),
            });
          }
          break;
        }
        case "PONG": {
          setIsConnected(true);
          if (msg.role === "secondary") {
            setSecondaryPath(msg.path);
          }
          break;
        }
        case "NAVIGATE": {
          if (role === "secondary" && (mode === "duplicate" || msg.force)) {
            const activeMode: ActiveScreenMode =
              mode === "extended" ? "extended" : "duplicate";
            const nextUrl = buildSecondaryScreenUrl(
              msg.path,
              activeMode,
              sessionId,
            );
            const currentClean = getCurrentCleanPath(pathname);
            if (stripScreenQueryParams(msg.path) !== currentClean) {
              router.replace(nextUrl);
            }
          }
          break;
        }
        case "SCROLL": {
          if (role === "secondary" && mode === "duplicate") {
            const maxScroll = Math.max(
              0,
              document.documentElement.scrollHeight - window.innerHeight,
            );
            isApplyingRemoteScrollRef.current = true;
            window.scrollTo({
              top: Math.round(msg.scrollRatio * maxScroll),
              behavior: "auto",
            });
            window.setTimeout(() => {
              isApplyingRemoteScrollRef.current = false;
            }, 60);
          }
          break;
        }
        case "MODE_CHANGE": {
          if (role === "secondary") {
            setMode(msg.mode);
            const targetPath = msg.path ?? getCurrentCleanPath(pathname);
            const nextUrl = buildSecondaryScreenUrl(
              targetPath,
              msg.mode,
              sessionId,
            );
            router.replace(nextUrl);
          }
          break;
        }
        case "CLOSE": {
          setIsConnected(false);
          setSecondaryPath(null);
          if (role === "primary") {
            setMode("single");
            secondaryWindowRef.current = null;
          } else {
            setMode("single");
            setRole("primary");
            router.replace(getCurrentCleanPath(pathname));
          }
          break;
        }
      }
    };

    channel.addEventListener("message", handleMessage);

    // Announce presence when secondary window mounts
    if (role === "secondary" && mode !== "single" && sessionId) {
      postMessage({
        type: "PONG",
        senderId: getWindowId(),
        sessionId,
        mode,
        role: "secondary",
        path: getCurrentCleanPath(pathname),
      });
    }

    return () => {
      channel.removeEventListener("message", handleMessage);
      channel.close();
      channelRef.current = null;
    };
  }, [
    getWindowId,
    mode,
    pathname,
    postMessage,
    role,
    router,
    sessionId,
    setIsConnected,
    setMode,
    setRole,
    setSecondaryPath,
  ]);

  // Broadcast route changes from primary -> secondary in duplicate mode
  useEffect(() => {
    if (role !== "primary" || mode !== "duplicate" || !isConnected || !sessionId) {
      return;
    }

    const cleanPath = getCurrentCleanPath(pathname);
    postMessage({
      type: "NAVIGATE",
      senderId: getWindowId(),
      sessionId,
      path: cleanPath,
    });
  }, [getWindowId, isConnected, mode, pathname, postMessage, role, sessionId]);

  // Report secondary window's current path back to primary
  useEffect(() => {
    if (role !== "secondary" || mode === "single" || !sessionId) {
      return;
    }

    postMessage({
      type: "PONG",
      senderId: getWindowId(),
      sessionId,
      mode,
      role: "secondary",
      path: getCurrentCleanPath(pathname),
    });
  }, [getWindowId, mode, pathname, postMessage, role, sessionId]);

  // Sync scroll position from primary -> secondary in duplicate mode
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      role !== "primary" ||
      mode !== "duplicate" ||
      !isConnected ||
      !sessionId
    ) {
      return;
    }

    let rafId: number | null = null;

    const handleScroll = () => {
      if (isApplyingRemoteScrollRef.current || rafId !== null) {
        return;
      }

      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        const scrollRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        postMessage({
          type: "SCROLL",
          senderId: getWindowId(),
          sessionId,
          scrollRatio,
        });
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [getWindowId, isConnected, mode, postMessage, role, sessionId]);

  // Notify peer window when this window closes
  useEffect(() => {
    if (typeof window === "undefined" || mode === "single" || !sessionId) {
      return;
    }

    const handleBeforeUnload = () => {
      postMessage({
        type: "CLOSE",
        senderId: getWindowId(),
        sessionId,
      });
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [getWindowId, mode, postMessage, sessionId]);

  const openSecondaryWindow = useCallback(
    (nextMode: ActiveScreenMode, targetPath: string) => {
      if (typeof window === "undefined") {
        return;
      }

      setPopupBlocked(false);

      const activeSessionId = sessionId || generateScreenId("session");
      if (!sessionId) {
        setSessionIdOverride(activeSessionId);
      }

      // If secondary window is already open and alive, switch its mode instead of opening a duplicate popup
      if (secondaryWindowRef.current && !secondaryWindowRef.current.closed) {
        setMode(nextMode);
        setIsConnected(true);
        setSecondaryPath(targetPath);
        postMessage({
          type: "MODE_CHANGE",
          senderId: getWindowId(),
          sessionId: activeSessionId,
          mode: nextMode,
          path: targetPath,
        });
        secondaryWindowRef.current.focus();
        return;
      }

      const url = buildSecondaryScreenUrl(
        targetPath,
        nextMode,
        activeSessionId,
      );
      const features = buildWindowFeatures(nextMode);
      const opened = window.open(
        url,
        `budgetin-screen-${activeSessionId}`,
        features,
      );

      if (!opened) {
        setPopupBlocked(true);
        return;
      }

      secondaryWindowRef.current = opened;
      setRole("primary");
      setMode(nextMode);
      setIsConnected(true);
      setSecondaryPath(targetPath);

      // Best-effort placement on secondary monitor if Window Management API is granted
      void detectSecondaryMonitorBounds().then((bounds) => {
        if (!bounds || opened.closed) {
          return;
        }
        try {
          opened.moveTo(bounds.left, bounds.top);
          opened.resizeTo(bounds.width, bounds.height);
        } catch {
          // Browser may restrict moveTo/resizeTo without permission
        }
      });
    },
    [
      getWindowId,
      postMessage,
      sessionId,
      setIsConnected,
      setMode,
      setRole,
      setSecondaryPath,
    ],
  );

  const openDuplicateScreen = useCallback(() => {
    const cleanPath = getCurrentCleanPath(pathname);
    openSecondaryWindow("duplicate", cleanPath);
  }, [openSecondaryWindow, pathname]);

  const openExtendedScreen = useCallback(
    (targetPath?: string) => {
      const cleanPath = getCurrentCleanPath(pathname);
      const resolvedTarget = targetPath ?? getExtendedScreenDefaultPath(cleanPath);
      openSecondaryWindow("extended", resolvedTarget);
    },
    [openSecondaryWindow, pathname],
  );

  const switchMode = useCallback(
    (nextMode: ActiveScreenMode) => {
      const cleanPath = getCurrentCleanPath(pathname);
      const targetPath =
        nextMode === "duplicate"
          ? cleanPath
          : getExtendedScreenDefaultPath(cleanPath);

      if (role === "primary") {
        openSecondaryWindow(nextMode, targetPath);
      } else {
        setMode(nextMode);
        const nextUrl = buildSecondaryScreenUrl(targetPath, nextMode, sessionId);
        router.replace(nextUrl);
      }
    },
    [openSecondaryWindow, pathname, role, router, sessionId, setMode],
  );

  const sendRouteToSecondary = useCallback(
    (targetPath: string) => {
      if (role !== "primary") {
        return;
      }

      if (!isConnected || mode === "single") {
        openExtendedScreen(targetPath);
        return;
      }

      setSecondaryPath(targetPath);
      postMessage({
        type: "NAVIGATE",
        senderId: getWindowId(),
        sessionId,
        path: targetPath,
        force: true,
      });
    },
    [
      getWindowId,
      isConnected,
      mode,
      openExtendedScreen,
      postMessage,
      role,
      sessionId,
      setSecondaryPath,
    ],
  );

  const disconnectScreen = useCallback(() => {
    if (sessionId) {
      postMessage({
        type: "CLOSE",
        senderId: getWindowId(),
        sessionId,
      });
    }

    if (role === "primary") {
      if (secondaryWindowRef.current && !secondaryWindowRef.current.closed) {
        secondaryWindowRef.current.close();
      }
      secondaryWindowRef.current = null;
      setMode("single");
      setIsConnected(false);
      setSecondaryPath(null);
      setPopupBlocked(false);
    } else {
      setMode("single");
      setRole("primary");
      setIsConnected(false);
      router.replace(getCurrentCleanPath(pathname));
    }
  }, [
    getWindowId,
    pathname,
    postMessage,
    role,
    router,
    sessionId,
    setIsConnected,
    setMode,
    setRole,
    setSecondaryPath,
  ]);

  const value = useMemo<MultiScreenContextValue>(
    () => ({
      mode,
      role,
      sessionId,
      isConnected,
      secondaryPath,
      popupBlocked,
      openDuplicateScreen,
      openExtendedScreen,
      switchMode,
      sendRouteToSecondary,
      disconnectScreen,
    }),
    [
      disconnectScreen,
      isConnected,
      mode,
      openDuplicateScreen,
      openExtendedScreen,
      popupBlocked,
      role,
      secondaryPath,
      sendRouteToSecondary,
      sessionId,
      switchMode,
    ],
  );

  return (
    <MultiScreenContext.Provider value={value}>
      {role === "secondary" && mode !== "single" ? (
        <div
          role="status"
          data-testid="secondary-screen-banner"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-primary/30 bg-brand-soft px-4 py-2 text-xs font-medium text-brand-primary"
        >
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-brand-primary" />
            <span>
              {mode === "duplicate"
                ? t("display.secondaryDuplicateBanner")
                : t("display.secondaryExtendedBanner")}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                switchMode(mode === "duplicate" ? "extended" : "duplicate")
              }
              className="cursor-pointer rounded-full border border-brand-primary/40 bg-surface px-2.5 py-1 text-xs font-semibold text-brand-primary transition-colors hover:bg-brand-primary hover:text-white"
            >
              {mode === "duplicate"
                ? t("display.switchToExtended")
                : t("display.switchToDuplicate")}
            </button>
            <button
              type="button"
              onClick={disconnectScreen}
              className="cursor-pointer rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-xs font-semibold text-ink-secondary transition-colors hover:border-red-400 hover:text-red-600"
            >
              {t("display.exitSecondary")}
            </button>
          </div>
        </div>
      ) : null}
      {children}
    </MultiScreenContext.Provider>
  );
}

export function useMultiScreen(): MultiScreenContextValue {
  const ctx = useContext(MultiScreenContext);
  if (!ctx) {
    throw new Error(
      "useMultiScreen harus dipanggil di dalam <MultiScreenProvider>.",
    );
  }
  return ctx;
}
