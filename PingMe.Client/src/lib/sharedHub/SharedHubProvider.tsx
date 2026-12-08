import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { HttpTransportType } from "@microsoft/signalr";
import type { HubStatus } from "./Protocol";
import { SharedHubConnection } from "./SharedHubConnection";

export interface SharedHubContextValue {
  hub: SharedHubConnection | null;
  onHubEvent: (event: string, handler: (...args: unknown[]) => void) => () => void;
  offHubEvent: (event: string, handler: (...args: unknown[]) => void) => void;
  joinHubGroup: (group: string) => () => void;
  invokeHubMethod: <T = unknown>(method: string, ...args: unknown[]) => Promise<T>;
  sendHubMessage: (method: string, ...args: unknown[]) => Promise<void>;
}

const SharedHubContext = createContext<SharedHubContextValue | null>(null);

export interface SharedHubProviderProps {
  hubUrl: string;
  userKey?: string;
  accessTokenFactory: () => string | Promise<string>;
  headers?: Record<string, string>;
  invokeTimeoutMs?: number;
  transport?: HttpTransportType;
  skipNegotiation?: boolean;
  onLeaderChange?: (isLeader: boolean) => void;
  children: ReactNode;
}

export function SharedHubProvider({
  hubUrl,
  userKey,
  accessTokenFactory,
  headers,
  invokeTimeoutMs,
  transport,
  skipNegotiation,
  onLeaderChange,
  children,
}: SharedHubProviderProps) {
  const [hub, setHub] = useState<SharedHubConnection | null>(null);
  const [generation, setGeneration] = useState(0);

  // Keep volatile options in refs so the connection only recreates when hubUrl/userKey/generation change
  const accessTokenFactoryRef = useRef(accessTokenFactory);
  accessTokenFactoryRef.current = accessTokenFactory;

  const optionsRef = useRef({ headers, invokeTimeoutMs, transport, skipNegotiation });
  optionsRef.current = { headers, invokeTimeoutMs, transport, skipNegotiation };

  const onLeaderChangeRef = useRef(onLeaderChange);
  onLeaderChangeRef.current = onLeaderChange;

  const hubRef = useRef<SharedHubConnection | null>(null);

  // Buffer child subscriptions registered before parent effect creates the SharedHubConnection
  const eventRegistryRef = useRef<Map<string, Set<(...args: unknown[]) => void>>>(new Map());
  const eventUnsubsRef = useRef<Map<string, () => void>>(new Map());
  const groupRegistryRef = useRef<Map<string, number>>(new Map());
  const groupReleasesRef = useRef<Map<string, () => void>>(new Map());

  // Handle Back/Forward Cache (bfcache) cleanly so suspended pages don't hold Web Locks
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePageHide = (e: PageTransitionEvent) => {
      if (e.persisted && hubRef.current) {
        void hubRef.current.dispose();
        hubRef.current = null;
        setHub(null);
      }
    };

    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setGeneration((g) => g + 1);
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  useEffect(() => {
    eventUnsubsRef.current.clear();
    groupReleasesRef.current.clear();

    if (!hubUrl || !userKey) {
      hubRef.current = null;
      setHub(null);
      return;
    }

    const instance = new SharedHubConnection({
      hubUrl,
      userKey,
      accessTokenFactory: () => accessTokenFactoryRef.current(),
      headers: optionsRef.current.headers,
      invokeTimeoutMs: optionsRef.current.invokeTimeoutMs,
      transport: optionsRef.current.transport,
      skipNegotiation: optionsRef.current.skipNegotiation,
      onLeaderChange: (isLeader) => onLeaderChangeRef.current?.(isLeader),
    });

    hubRef.current = instance;

    // Attach buffered child event handlers & groups before starting
    for (const [ev, handlers] of eventRegistryRef.current) {
      for (const h of handlers) {
        const key = `${ev}:${Math.random()}`;
        eventUnsubsRef.current.set(key, instance.on(ev, h));
      }
    }
    for (const [grp, count] of groupRegistryRef.current) {
      if (count > 0) {
        groupReleasesRef.current.set(grp, instance.joinGroup(grp));
      }
    }

    instance.start();
    setHub(instance);

    return () => {
      hubRef.current = null;
      eventUnsubsRef.current.clear();
      groupReleasesRef.current.clear();
      void instance.dispose();
    };
  }, [hubUrl, userKey, generation]);

  const onHubEvent = useCallback(
    (event: string, handler: (...args: unknown[]) => void) => {
      const key = event.toLowerCase();
      let set = eventRegistryRef.current.get(key);
      if (!set) {
        set = new Set();
        eventRegistryRef.current.set(key, set);
      }
      set.add(handler);

      const unsubHub = hubRef.current?.on(key, handler);

      return () => {
        const s = eventRegistryRef.current.get(key);
        if (s) {
          s.delete(handler);
          if (s.size === 0) eventRegistryRef.current.delete(key);
        }
        unsubHub?.();
        hubRef.current?.off(key, handler);
      };
    },
    [],
  );

  const offHubEvent = useCallback(
    (event: string, handler: (...args: unknown[]) => void) => {
      const key = event.toLowerCase();
      const s = eventRegistryRef.current.get(key);
      if (s) {
        s.delete(handler);
        if (s.size === 0) eventRegistryRef.current.delete(key);
      }
      hubRef.current?.off(key, handler);
    },
    [],
  );

  const joinHubGroup = useCallback((group: string) => {
    const cur = groupRegistryRef.current.get(group) ?? 0;
    groupRegistryRef.current.set(group, cur + 1);
    if (cur === 0 && hubRef.current) {
      groupReleasesRef.current.set(group, hubRef.current.joinGroup(group));
    }

    let released = false;
    return () => {
      if (released) return;
      released = true;
      const latest = groupRegistryRef.current.get(group) ?? 0;
      if (latest <= 1) {
        groupRegistryRef.current.delete(group);
        groupReleasesRef.current.get(group)?.();
        groupReleasesRef.current.delete(group);
      } else {
        groupRegistryRef.current.set(group, latest - 1);
      }
    };
  }, []);

  const invokeHubMethod = useCallback(
    <T = unknown,>(method: string, ...args: unknown[]): Promise<T> => {
      if (!hubRef.current) {
        return Promise.reject(new Error("SignalR hub is not initialized."));
      }
      return hubRef.current.invoke<T>(method, ...args);
    },
    [],
  );

  const sendHubMessage = useCallback((method: string, ...args: unknown[]): Promise<void> => {
    if (!hubRef.current) {
      return Promise.resolve();
    }
    return hubRef.current.send(method, ...args);
  }, []);

  const value = useMemo<SharedHubContextValue>(
    () => ({
      hub,
      onHubEvent,
      offHubEvent,
      joinHubGroup,
      invokeHubMethod,
      sendHubMessage,
    }),
    [hub, onHubEvent, offHubEvent, joinHubGroup, invokeHubMethod, sendHubMessage],
  );

  return <SharedHubContext.Provider value={value}>{children}</SharedHubContext.Provider>;
}

// ── Exported React Hooks ─────────────────────────────────────────────────────

export function useSharedHub(): SharedHubContextValue {
  const ctx = useContext(SharedHubContext);
  if (!ctx) {
    throw new Error("useSharedHub must be used inside a SharedHubProvider.");
  }
  return ctx;
}

export function useHubEvent(
  event: string,
  handler: (...args: unknown[]) => void,
): void {
  const { onHubEvent } = useSharedHub();
  const handlerRef = useRef(handler);

  useLayoutEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    return onHubEvent(event, (...args: unknown[]) => {
      handlerRef.current(...args);
    });
  }, [event, onHubEvent]);
}

export function useHubGroup(group: string | null | undefined): void {
  const { joinHubGroup } = useSharedHub();
  useEffect(() => {
    if (!group) return;
    return joinHubGroup(group);
  }, [group, joinHubGroup]);
}

export function useHubStatus(): HubStatus {
  const { hub } = useSharedHub();

  return useSyncExternalStore(
    useCallback(
      (onStoreChange) => (hub ? hub.subscribeStatus(onStoreChange) : () => {}),
      [hub],
    ),
    useCallback(() => (hub ? hub.getStatusSnapshot() : "disconnected"), [hub]),
    () => "disconnected" as HubStatus,
  );
}

export function useIsHubLeader(): boolean {
  const { hub } = useSharedHub();

  return useSyncExternalStore(
    useCallback(
      (onStoreChange) => (hub ? hub.subscribeLeader(onStoreChange) : () => {}),
      [hub],
    ),
    useCallback(() => (hub ? hub.getIsLeaderSnapshot() : false), [hub]),
    () => false,
  );
}

export function useHubLeaderChange(handler: (isLeader: boolean) => void): void {
  const { hub } = useSharedHub();
  const handlerRef = useRef(handler);

  useLayoutEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!hub) return;
    return hub.subscribeLeader((leader) => handlerRef.current(leader));
  }, [hub]);
}

export function useHubInvoke() {
  const { invokeHubMethod, sendHubMessage } = useSharedHub();
  return { invoke: invokeHubMethod, send: sendHubMessage };
}
