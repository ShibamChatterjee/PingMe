import {
  HubConnectionBuilder,
  HubConnectionState,
  HttpTransportType,
  LogLevel,
  type HubConnection,
  type IRetryPolicy,
  type RetryContext,
} from "@microsoft/signalr";
import {
  PROTOCOL_VERSION,
  type ChannelMessage,
  type HubStatus,
} from "./Protocol";
import { notifyToast } from "../errorHandler";

// ── Errors ───────────────────────────────────────────────────────────────────

export class LeaderChangedError extends Error {
  constructor(message = "SignalR leader tab changed during hub invocation.") {
    super(message);
    this.name = "LeaderChangedError";
  }
}

export class HubTimeoutError extends Error {
  constructor(message = "SignalR operation timed out.") {
    super(message);
    this.name = "HubTimeoutError";
  }
}

// ── Constants ────────────────────────────────────────────────────────────────

const PRUNE_INTERVAL_MS = 30_000;
const PRUNE_GRACE_MS = 10_000;
const LEADER_CHECK_INTERVAL_MS = 20_000;
const PONG_TIMEOUT_MS = 4_000;
const HEALTH_CHECK_TIMEOUT_MS = 5_000;
const GROUP_SYNC_DEBOUNCE_MS = 50;
const MAX_GROUPS_PER_CALL = 100;
const DEFAULT_INVOKE_TIMEOUT_MS = 30_000;

// ── Retry Policy with Random Jitter ──────────────────────────────────────────

class InfiniteJitterRetryPolicy implements IRetryPolicy {
  nextRetryDelayInMilliseconds(retryContext: RetryContext): number {
    const exp = Math.min(retryContext.previousRetryCount, 5);
    const maxDelay = Math.min(30_000, 1_000 * Math.pow(2, exp));
    // 50%–100% jitter spreads client reconnect storms after backend restarts
    return Math.round(maxDelay * (0.5 + Math.random() * 0.5));
  }
}

// ── Types ────────────────────────────────────────────────────────────────────

export interface SharedHubOptions {
  hubUrl: string;
  userKey: string;
  accessTokenFactory: () => string | Promise<string>;
  headers?: Record<string, string>;
  invokeTimeoutMs?: number;
  transport?: HttpTransportType;
  skipNegotiation?: boolean;
  onLeaderChange?: (isLeader: boolean) => void;
}

interface TabSubscriptionState {
  events: Set<string>;
  groups: Set<string>;
  joinedAt: number;
}

interface PendingInvoke {
  resolve: (value: unknown) => void;
  reject: (err: unknown) => void;
  timer: ReturnType<typeof setTimeout>;
}

// ── Helper ───────────────────────────────────────────────────────────────────

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// ── Core Engine ──────────────────────────────────────────────────────────────

export class SharedHubConnection {
  readonly scope: string;
  readonly tabId: string;
  readonly sharing: boolean;

  private readonly opts: SharedHubOptions;
  private readonly invokeTimeoutMs: number;
  private readonly tabLockName: string;
  private readonly leaderLockName: string;

  private channel: BroadcastChannel | null = null;
  private disposed = false;

  // Leadership & connection status
  private _status: HubStatus = "disconnected";
  private _connectionId: string | null = null;
  private _isLeader = false;
  private leaderReleaseResolve: (() => void) | null = null;
  private tabLockReleaseResolve: (() => void) | null = null;
  private warnedDisconnected = false;

  // Real SignalR connection (only created on leader)
  private connection: HubConnection | null = null;
  private connectionEpoch = 0;
  private registeredHubEvents = new Set<string>();

  // Local tab subscriptions
  private localHandlers = new Map<string, Set<(...args: unknown[]) => void>>();
  private groupRefs = new Map<string, number>();
  private publishMicrotaskScheduled = false;

  // Leader state tracking all tabs in this browser
  private tabs = new Map<string, TabSubscriptionState>();
  private joinedGroups = new Set<string>();
  private deniedGroups = new Set<string>();
  private groupSyncTimer: ReturnType<typeof setTimeout> | null = null;
  private groupSyncChain: Promise<void> = Promise.resolve();

  // Pending RPCs & liveness pings
  private pendingInvokes = new Map<string, PendingInvoke>();
  private pendingPongs = new Map<string, () => void>();
  private statusListeners = new Set<(status: HubStatus) => void>();
  private leaderListeners = new Set<(isLeader: boolean) => void>();
  private statusWaiters = new Set<() => void>();

  // Background timers & DOM listeners
  private pruneTimer: ReturnType<typeof setInterval> | null = null;
  private leaderCheckTimer: ReturnType<typeof setInterval> | null = null;
  private boundPageHide: (() => void) | null = null;
  private boundOnline: (() => void) | null = null;
  private boundVisibility: (() => void) | null = null;
  private healthCheckRunning = false;

  constructor(opts: SharedHubOptions) {
    this.opts = opts;
    this.invokeTimeoutMs = opts.invokeTimeoutMs ?? DEFAULT_INVOKE_TIMEOUT_MS;
    this.tabId = createId();
    this.scope = `signalr:v${PROTOCOL_VERSION}:${opts.hubUrl}:${opts.userKey}`;
    this.tabLockName = `${this.scope}:tab:${this.tabId}`;
    this.leaderLockName = `${this.scope}:leader`;

    this.sharing =
      typeof BroadcastChannel !== "undefined" &&
      typeof navigator !== "undefined" &&
      typeof navigator.locks?.request === "function" &&
      typeof navigator.locks?.query === "function";

    // Seed this tab's own state entry for unified leader aggregation
    this.tabs.set(this.tabId, {
      events: new Set(),
      groups: new Set(),
      joinedAt: Date.now(),
    });
  }

  // ── Reactive Getters & Subscriptions ─────────────────────────────────────

  get status(): HubStatus {
    return this._status;
  }

  get isLeader(): boolean {
    return this._isLeader;
  }

  get connectionId(): string | null {
    return this._connectionId;
  }

  get isConnected(): boolean {
    return this._status === "connected";
  }

  getStatusSnapshot = (): HubStatus => this._status;
  getIsLeaderSnapshot = (): boolean => this._isLeader;

  subscribeStatus(cb: (status: HubStatus) => void): () => void {
    this.statusListeners.add(cb);
    return () => this.statusListeners.delete(cb);
  }

  subscribeLeader(cb: (isLeader: boolean) => void): () => void {
    this.leaderListeners.add(cb);
    return () => this.leaderListeners.delete(cb);
  }

  /** Backward-compatible status listener helper matching legacy ChatHub.onStatusChange */
  onStatusChange(cb: (status: "connected" | "connecting" | "disconnected") => void): () => void {
    const mapStatus = (s: HubStatus): "connected" | "connecting" | "disconnected" =>
      s === "reconnecting" ? "connecting" : s;
    const listener = (s: HubStatus) => cb(mapStatus(s));
    this.statusListeners.add(listener);
    cb(mapStatus(this._status));
    return () => this.statusListeners.delete(listener);
  }

  // ── Lifecycle: Start & Dispose ───────────────────────────────────────────

  start(): void {
    if (this.disposed) return;

    if (!this.sharing) {
      // Fallback: no BroadcastChannel/Web Locks -> local single-tab leader
      this.attachDomListeners();
      void this.leaderLifetime();
      return;
    }

    if (!this.channel) {
      this.channel = new BroadcastChannel(this.scope);
      this.channel.onmessage = (ev: MessageEvent<ChannelMessage>) => {
        this.handleChannelMessage(ev.data);
      };
    }

    this.attachDomListeners();
    this.acquireTabLock();
    this.requestLeadership(false);
    this.startFollowerMonitor();
  }

  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;

    this.detachDomListeners();

    if (this.pruneTimer) {
      clearInterval(this.pruneTimer);
      this.pruneTimer = null;
    }
    if (this.leaderCheckTimer) {
      clearInterval(this.leaderCheckTimer);
      this.leaderCheckTimer = null;
    }
    if (this.groupSyncTimer) {
      clearTimeout(this.groupSyncTimer);
      this.groupSyncTimer = null;
    }

    // Reject any in-flight invokes
    for (const [id, pending] of this.pendingInvokes) {
      clearTimeout(pending.timer);
      pending.reject(new LeaderChangedError("SharedHubConnection disposed."));
      this.pendingInvokes.delete(id);
    }
    for (const resolvePong of this.pendingPongs.values()) {
      resolvePong();
    }
    this.pendingPongs.clear();

    if (this.sharing) {
      this.post({ type: "tab-closed", tabId: this.tabId });
    }

    await this.stepDown();

    if (this.tabLockReleaseResolve) {
      this.tabLockReleaseResolve();
      this.tabLockReleaseResolve = null;
    }

    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }

    this.setStatus("disconnected", null);
  }

  // ── Public Hub API (identical for leader & followers) ────────────────────

  on(event: string, cb: (...args: unknown[]) => void): () => void {
    const key = event.toLowerCase();
    let set = this.localHandlers.get(key);
    const addedNewEvent = !set;
    if (!set) {
      set = new Set();
      this.localHandlers.set(key, set);
    }
    set.add(cb);

    if (addedNewEvent) {
      this.syncLocalTabStateEntry();
      if (this._isLeader && this.connection) {
        this.ensureHubEventRegistered(key);
      } else if (this.sharing) {
        this.schedulePublishTabState();
      }
    }

    return () => this.off(event, cb);
  }

  off(event: string, cb: (...args: unknown[]) => void): void {
    const key = event.toLowerCase();
    const set = this.localHandlers.get(key);
    if (!set) return;
    set.delete(cb);
    if (set.size === 0) {
      this.localHandlers.delete(key);
      this.syncLocalTabStateEntry();
      if (this.sharing && !this._isLeader) {
        this.schedulePublishTabState();
      }
    }
  }

  /** Backward-compatible call-signaling subscription helper */
  onCall(event: string, cb: (payload: unknown) => void): () => void {
    return this.on(event, (payload) => cb(payload));
  }

  /** Ref-counted group membership; returns a one-shot release function. */
  joinGroup(group: string): () => void {
    const count = this.groupRefs.get(group) ?? 0;
    this.groupRefs.set(group, count + 1);

    if (count === 0) {
      this.syncLocalTabStateEntry();
      if (this._isLeader) {
        this.scheduleGroupSync();
      } else if (this.sharing) {
        this.schedulePublishTabState();
      }
    }

    let released = false;
    return () => {
      if (released) return;
      released = true;
      const cur = this.groupRefs.get(group) ?? 0;
      if (cur <= 1) {
        this.groupRefs.delete(group);
        this.syncLocalTabStateEntry();
        if (this._isLeader) {
          this.scheduleGroupSync();
        } else if (this.sharing) {
          this.schedulePublishTabState();
        }
      } else {
        this.groupRefs.set(group, cur - 1);
      }
    };
  }

  async invoke<T = unknown>(method: string, ...args: unknown[]): Promise<T> {
    if (this.disposed) {
      throw new Error("SharedHubConnection is disposed.");
    }

    if (this._isLeader || !this.sharing) {
      await this.waitForConnected();
      if (this._isLeader || !this.sharing) {
        if (!this.connection) {
          throw new Error("SignalR connection unavailable.");
        }
        return await this.connection.invoke<T>(method, ...args);
      }
    }

    return (await this.remoteCall(method, args, false)) as T;
  }

  async send(method: string, ...args: unknown[]): Promise<void> {
    if (this.disposed) return;

    if (this._isLeader || !this.sharing) {
      await this.waitForConnected();
      if (this._isLeader || !this.sharing) {
        if (!this.connection) return;
        await this.connection.send(method, ...args);
        return;
      }
    }

    await this.remoteCall(method, args, true);
  }

  /** Backward-compatible call-signaling invoke helper */
  async invokeCall(method: string, ...args: unknown[]): Promise<void> {
    try {
      await this.invoke(method, ...args);
    } catch (err) {
      console.warn(`SignalR invoke "${method}" failed:`, err);
    }
  }

  /** Broadcasts an event directly to sibling tabs in the same browser via BroadcastChannel. */
  emitPeerEvent(event: string, ...args: unknown[]): void {
    if (!this.sharing || this.disposed) return;
    this.post({
      type: "peer-event",
      originTabId: this.tabId,
      event: event.toLowerCase(),
      args,
    });
  }

  // ── Two-Lock Architecture (Web Locks API) ────────────────────────────────

  private acquireTabLock(): void {
    if (!this.sharing || this.disposed) return;
    void navigator.locks
      .request(this.tabLockName, () => {
        return new Promise<void>((resolve) => {
          this.tabLockReleaseResolve = resolve;
          if (this.disposed) resolve();
        });
      })
      .catch(() => {
        // Ignore lock abort on teardown
      });
  }

  private requestLeadership(steal: boolean): void {
    if (!this.sharing || this.disposed) return;

    const lockOptions: LockOptions = steal ? { steal: true } : {};

    void navigator.locks
      .request(this.leaderLockName, lockOptions, async () => {
        if (this.disposed) return;
        await this.leaderLifetime();
      })
      .catch(async (err: unknown) => {
        // Lock was stolen (AbortError) or released unexpectedly while suspended
        await this.stepDown();
        if (!this.disposed) {
          if ((err as { name?: string })?.name === "AbortError") {
            console.info("[SharedHub] Leadership stolen while suspended; stepping down.");
          }
          this.requestLeadership(false);
        }
      });
  }

  private async leaderLifetime(): Promise<void> {
    if (this.disposed) return;

    this.setIsLeader(true);
    this.setStatus("connecting", null);

    if (this.sharing) {
      this.post({
        type: "leader",
        tabId: this.tabId,
        status: this._status,
        connectionId: this._connectionId,
      });

      if (!this.pruneTimer) {
        this.pruneTimer = setInterval(() => {
          void this.pruneDeadTabs();
        }, PRUNE_INTERVAL_MS);
      }
    }

    const epoch = ++this.connectionEpoch;
    this.registeredHubEvents.clear();
    this.joinedGroups.clear();
    this.deniedGroups.clear();

    const builder = new HubConnectionBuilder()
      .withUrl(this.opts.hubUrl, {
        accessTokenFactory: () => this.opts.accessTokenFactory(),
        headers: this.opts.headers,
        ...(this.opts.transport !== undefined ? { transport: this.opts.transport } : {}),
        ...(this.opts.skipNegotiation !== undefined
          ? { skipNegotiation: this.opts.skipNegotiation }
          : {}),
      })
      .withAutomaticReconnect(new InfiniteJitterRetryPolicy())
      .withServerTimeout(60_000)
      .withKeepAliveInterval(15_000)
      .configureLogging(LogLevel.Warning);

    const conn = builder.build();
    this.connection = conn;

    // Register hub handlers for all events desired by local & follower tabs
    for (const ev of this.collectAllDesiredEvents()) {
      this.ensureHubEventRegistered(ev);
    }

    conn.onreconnecting(() => {
      if (this.connectionEpoch !== epoch || this.disposed) return;
      this.setStatus("reconnecting", null);
      if (!this.warnedDisconnected) {
        this.warnedDisconnected = true;
        notifyToast("Real-time connection interrupted. Reconnecting…", "warning", "SignalR");
      }
    });

    conn.onreconnected((connId) => {
      if (this.connectionEpoch !== epoch || this.disposed) return;
      this.connectionEpoch++;
      this.joinedGroups.clear();
      this.deniedGroups.clear();
      this.setStatus("connected", connId ?? conn.connectionId ?? null);
      if (this.warnedDisconnected) {
        this.warnedDisconnected = false;
        notifyToast("Real-time connection restored.", "success", "SignalR");
      }
      this.scheduleGroupSync();
    });

    conn.onclose(() => {
      if (this.connectionEpoch !== epoch || this.disposed || !this._isLeader) return;
      this.setStatus("disconnected", null);
      // Unexpected terminal close -> restart connect loop
      void this.connectLoop(conn, this.connectionEpoch);
    });

    void this.connectLoop(conn, epoch);

    // Hold the leader lock unresolved until stepDown() or dispose()
    await new Promise<void>((resolve) => {
      this.leaderReleaseResolve = resolve;
    });
  }

  private async connectLoop(conn: HubConnection, epoch: number): Promise<void> {
    let attempt = 0;
    while (!this.disposed && this._isLeader && this.connection === conn) {
      if (conn.state === HubConnectionState.Connected) return;

      if (conn.state === HubConnectionState.Disconnected) {
        this.setStatus(attempt === 0 ? "connecting" : "reconnecting", null);
        try {
          await conn.start();
          if (this.disposed || this.connection !== conn) {
            await conn.stop().catch(() => {});
            return;
          }
          if (this.connectionEpoch === epoch || this.connection === conn) {
            this.joinedGroups.clear();
            this.deniedGroups.clear();
            this.setStatus("connected", conn.connectionId ?? null);
            if (this.warnedDisconnected) {
              this.warnedDisconnected = false;
              notifyToast("Real-time connection restored.", "success", "SignalR");
            }
            this.scheduleGroupSync();
          }
          return;
        } catch (err) {
          attempt++;
          if (attempt === 2 && !this.warnedDisconnected) {
            this.warnedDisconnected = true;
            notifyToast("Connecting to real-time server…", "warning", "SignalR");
          }
          const delay = new InfiniteJitterRetryPolicy().nextRetryDelayInMilliseconds({
            previousRetryCount: attempt,
            elapsedMilliseconds: 0,
            retryReason: err instanceof Error ? err : new Error("Connect failed"),
          });
          await new Promise((r) => setTimeout(r, delay));
        }
      } else {
        // Connecting or Reconnecting internally
        await new Promise((r) => setTimeout(r, 500));
      }
    }
  }

  private async stepDown(): Promise<void> {
    const wasLeader = this._isLeader;
    this.setIsLeader(false);

    if (this.pruneTimer) {
      clearInterval(this.pruneTimer);
      this.pruneTimer = null;
    }
    if (this.groupSyncTimer) {
      clearTimeout(this.groupSyncTimer);
      this.groupSyncTimer = null;
    }

    this.connectionEpoch++;
    this.registeredHubEvents.clear();
    this.joinedGroups.clear();
    this.deniedGroups.clear();

    const conn = this.connection;
    this.connection = null;
    if (conn) {
      await conn.stop().catch(() => {});
    }

    if (this.leaderReleaseResolve) {
      this.leaderReleaseResolve();
      this.leaderReleaseResolve = null;
    }

    if (wasLeader && !this.disposed) {
      this.setStatus("connecting", null);
    }
  }

  // ── Frozen Leader Recovery & Health Check ────────────────────────────────

  private startFollowerMonitor(): void {
    if (this.leaderCheckTimer || !this.sharing) return;
    this.leaderCheckTimer = setInterval(() => {
      if (this.disposed || this._isLeader) return;
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      void this.verifyLeader();
    }, LEADER_CHECK_INTERVAL_MS);
  }

  private async verifyLeader(): Promise<void> {
    if (!this.sharing || this._isLeader || this.disposed) return;
    const alive = await this.pingLeader();
    if (
      !alive &&
      !this.disposed &&
      !this._isLeader &&
      (typeof document === "undefined" || document.visibilityState === "visible")
    ) {
      console.warn("[SharedHub] Leader unresponsive; stealing leadership.");
      this.requestLeadership(true);
    }
  }

  private pingLeader(): Promise<boolean> {
    if (!this.sharing || this.disposed) return Promise.resolve(true);
    const nonce = createId();
    return new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => {
        this.pendingPongs.delete(nonce);
        resolve(false);
      }, PONG_TIMEOUT_MS);

      this.pendingPongs.set(nonce, () => {
        clearTimeout(timer);
        this.pendingPongs.delete(nonce);
        resolve(true);
      });

      this.post({ type: "ping", tabId: this.tabId, nonce });
    });
  }

  private async checkConnectionHealth(): Promise<void> {
    if (this.disposed || !this._isLeader || this.healthCheckRunning) return;
    const conn = this.connection;
    if (!conn || conn.state !== HubConnectionState.Connected) return;

    this.healthCheckRunning = true;
    try {
      await Promise.race([
        conn.invoke("Ping"),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new HubTimeoutError("Ping health check timed out.")), HEALTH_CHECK_TIMEOUT_MS),
        ),
      ]);
    } catch (err) {
      if (this.disposed || !this._isLeader || this.connection !== conn) return;
      console.warn("[SharedHub] Half-open connection detected on resume; restarting:", err);
      const epoch = ++this.connectionEpoch;
      this.setStatus("reconnecting", null);
      await conn.stop().catch(() => {});
      if (!this.disposed && this._isLeader && this.connection === conn) {
        void this.connectLoop(conn, epoch);
      }
    } finally {
      this.healthCheckRunning = false;
    }
  }

  // ── Event Fan-out & Ref-Counted Group Sync ─────────────────────────────

  private syncLocalTabStateEntry(): void {
    const existing = this.tabs.get(this.tabId);
    this.tabs.set(this.tabId, {
      events: new Set(this.localHandlers.keys()),
      groups: new Set(this.groupRefs.keys()),
      joinedAt: existing?.joinedAt ?? Date.now(),
    });
  }

  private schedulePublishTabState(): void {
    if (!this.sharing || this._isLeader || this.disposed || this.publishMicrotaskScheduled) {
      return;
    }
    this.publishMicrotaskScheduled = true;
    queueMicrotask(() => {
      this.publishMicrotaskScheduled = false;
      if (this.disposed || this._isLeader || !this.sharing) return;
      this.post({
        type: "tab-state",
        tabId: this.tabId,
        events: Array.from(this.localHandlers.keys()),
        groups: Array.from(this.groupRefs.keys()),
      });
    });
  }

  private collectAllDesiredEvents(): Set<string> {
    const all = new Set<string>(this.localHandlers.keys());
    for (const tab of this.tabs.values()) {
      for (const ev of tab.events) all.add(ev);
    }
    return all;
  }

  private collectAllDesiredGroups(): Set<string> {
    const all = new Set<string>(this.groupRefs.keys());
    for (const tab of this.tabs.values()) {
      for (const grp of tab.groups) all.add(grp);
    }
    return all;
  }

  private ensureHubEventRegistered(eventLower: string): void {
    if (!this.connection || this.registeredHubEvents.has(eventLower)) return;
    this.registeredHubEvents.add(eventLower);

    this.connection.on(eventLower, (...args: unknown[]) => {
      this.deliverLocal(eventLower, args);
      if (this.sharing && this._isLeader) {
        this.post({
          type: "event",
          tabId: this.tabId,
          event: eventLower,
          args,
        });
      }
    });
  }

  private deliverLocal(eventLower: string, args: unknown[]): void {
    const handlers = this.localHandlers.get(eventLower);
    if (!handlers || handlers.size === 0) return;
    for (const fn of Array.from(handlers)) {
      try {
        fn(...args);
      } catch (err) {
        console.error(`[SharedHub] Handler error for "${eventLower}":`, err);
      }
    }
  }

  private scheduleGroupSync(): void {
    if (!this._isLeader || this.disposed) return;
    if (this.groupSyncTimer) clearTimeout(this.groupSyncTimer);
    this.groupSyncTimer = setTimeout(() => {
      this.groupSyncTimer = null;
      this.groupSyncChain = this.groupSyncChain
        .then(() => this.syncGroups())
        .catch((err) => console.warn("[SharedHub] syncGroups failed:", err));
    }, GROUP_SYNC_DEBOUNCE_MS);
  }

  private async syncGroups(): Promise<void> {
    if (!this._isLeader || this.disposed) return;
    const conn = this.connection;
    if (!conn || conn.state !== HubConnectionState.Connected) return;
    const epoch = this.connectionEpoch;

    const desired = this.collectAllDesiredGroups();

    // Clear denied flag if all tabs stopped wanting that group
    for (const g of Array.from(this.deniedGroups)) {
      if (!desired.has(g)) this.deniedGroups.delete(g);
    }

    const toLeave = Array.from(this.joinedGroups).filter((g) => !desired.has(g));
    const toJoin = Array.from(desired).filter(
      (g) => !this.joinedGroups.has(g) && !this.deniedGroups.has(g),
    );

    if (toLeave.length === 0 && toJoin.length === 0) return;

    // Batch in chunks of MAX_GROUPS_PER_CALL = 100
    for (let i = 0; i < Math.max(toLeave.length, toJoin.length); i += MAX_GROUPS_PER_CALL) {
      if (this.connectionEpoch !== epoch || this.disposed || conn.state !== HubConnectionState.Connected) {
        return;
      }
      const joinChunk = toJoin.slice(i, i + MAX_GROUPS_PER_CALL);
      const leaveChunk = toLeave.slice(i, i + MAX_GROUPS_PER_CALL);

      const denied = await conn.invoke<string[]>("UpdateGroups", joinChunk, leaveChunk);
      if (this.connectionEpoch !== epoch || this.disposed) return;

      const deniedSet = new Set(denied ?? []);
      for (const g of leaveChunk) this.joinedGroups.delete(g);
      for (const g of joinChunk) {
        if (deniedSet.has(g)) {
          this.deniedGroups.add(g);
        } else {
          this.joinedGroups.add(g);
        }
      }
    }
  }

  private async pruneDeadTabs(): Promise<void> {
    if (!this.sharing || !this._isLeader || this.disposed) return;
    try {
      const state = await navigator.locks.query();
      const held = new Set((state.held ?? []).map((l) => l.name));
      const now = Date.now();
      let changed = false;

      for (const [id, info] of this.tabs) {
        if (id === this.tabId) continue;
        if (now - info.joinedAt < PRUNE_GRACE_MS) continue;
        const lockName = `${this.scope}:tab:${id}`;
        if (!held.has(lockName)) {
          this.tabs.delete(id);
          changed = true;
        }
      }

      if (changed) {
        this.scheduleGroupSync();
      }
    } catch {
      // Ignore query failures in restricted contexts
    }
  }

  // ── RPC Invocation Proxying ──────────────────────────────────────────────

  private async waitForConnected(): Promise<void> {
    if (this._status === "connected") return;

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.statusWaiters.delete(check);
        reject(new HubTimeoutError("Timed out waiting for SignalR connection."));
      }, this.invokeTimeoutMs);

      const check = () => {
        if (this.disposed) {
          clearTimeout(timer);
          this.statusWaiters.delete(check);
          reject(new LeaderChangedError("SharedHubConnection disposed."));
          return;
        }
        if (this._status === "connected") {
          clearTimeout(timer);
          this.statusWaiters.delete(check);
          resolve();
        }
      };

      this.statusWaiters.add(check);
    });
  }

  private async remoteCall(method: string, args: unknown[], fireAndForget: boolean): Promise<unknown> {
    await this.waitForConnected();

    if (this._isLeader) {
      if (!this.connection) throw new Error("SignalR connection unavailable.");
      return fireAndForget
        ? await this.connection.send(method, ...args)
        : await this.connection.invoke(method, ...args);
    }

    const id = createId();

    return await new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingInvokes.delete(id);
        void this.verifyLeader();
        reject(new HubTimeoutError(`SignalR call "${method}" timed out.`));
      }, this.invokeTimeoutMs);

      this.pendingInvokes.set(id, { resolve, reject, timer });
      this.post({
        type: "invoke",
        id,
        tabId: this.tabId,
        method,
        args,
        fireAndForget,
      });
    });
  }

  private async handleRemoteInvoke(
    msg: Extract<ChannelMessage, { type: "invoke" }>,
  ): Promise<void> {
    if (!this._isLeader || !this.connection || this.disposed) return;

    try {
      await this.waitForConnected();
      const result = msg.fireAndForget
        ? await this.connection.send(msg.method, ...msg.args)
        : await this.connection.invoke(msg.method, ...msg.args);

      this.post({
        type: "invoke-result",
        id: msg.id,
        targetTabId: msg.tabId,
        ok: true,
        result,
      });
    } catch (err) {
      this.post({
        type: "invoke-result",
        id: msg.id,
        targetTabId: msg.tabId,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // ── BroadcastChannel Handling ────────────────────────────────────────────

  private post(msg: ChannelMessage): void {
    try {
      this.channel?.postMessage(msg);
    } catch (err) {
      console.warn("[SharedHub] BroadcastChannel postMessage failed:", err);
    }
  }

  private handleChannelMessage(msg: ChannelMessage): void {
    if (this.disposed) return;

    switch (msg.type) {
      case "leader": {
        if (msg.tabId === this.tabId) return;
        // Another tab legitimately won/stole leadership -> step down if we thought we were leader
        if (this._isLeader) {
          void this.stepDown();
        }
        // Fail fast in-flight follower invokes targeting the previous leader
        for (const [id, pending] of this.pendingInvokes) {
          clearTimeout(pending.timer);
          pending.reject(new LeaderChangedError());
          this.pendingInvokes.delete(id);
        }
        this.setStatus(msg.status, msg.connectionId);
        this.schedulePublishTabState();
        break;
      }

      case "tab-state": {
        if (!this._isLeader || msg.tabId === this.tabId) return;
        const existing = this.tabs.get(msg.tabId);
        this.tabs.set(msg.tabId, {
          events: new Set(msg.events.map((e) => e.toLowerCase())),
          groups: new Set(msg.groups),
          joinedAt: existing?.joinedAt ?? Date.now(),
        });
        for (const ev of msg.events) {
          this.ensureHubEventRegistered(ev.toLowerCase());
        }
        this.scheduleGroupSync();
        break;
      }

      case "tab-closed": {
        if (!this._isLeader || msg.tabId === this.tabId) return;
        if (this.tabs.delete(msg.tabId)) {
          this.scheduleGroupSync();
        }
        break;
      }

      case "status": {
        if (this._isLeader || msg.tabId === this.tabId) return;
        this.setStatus(msg.status, msg.connectionId);
        break;
      }

      case "event": {
        if (this._isLeader || msg.tabId === this.tabId) return;
        this.deliverLocal(msg.event.toLowerCase(), msg.args);
        break;
      }

      case "peer-event": {
        if (msg.originTabId === this.tabId) return;
        this.deliverLocal(msg.event.toLowerCase(), msg.args);
        break;
      }

      case "ping": {
        if (this._isLeader) {
          this.post({ type: "pong", tabId: this.tabId, nonce: msg.nonce });
        }
        break;
      }

      case "pong": {
        const resolver = this.pendingPongs.get(msg.nonce);
        if (resolver) resolver();
        break;
      }

      case "invoke": {
        if (this._isLeader && msg.tabId !== this.tabId) {
          void this.handleRemoteInvoke(msg);
        }
        break;
      }

      case "invoke-result": {
        if (msg.targetTabId !== this.tabId) return;
        const pending = this.pendingInvokes.get(msg.id);
        if (!pending) return;
        clearTimeout(pending.timer);
        this.pendingInvokes.delete(msg.id);
        if (msg.ok) {
          pending.resolve(msg.result);
        } else {
          pending.reject(new Error(msg.error || "SignalR invoke failed."));
        }
        break;
      }
    }
  }

  // ── Status & DOM Listeners ───────────────────────────────────────────────

  private setStatus(status: HubStatus, connectionId: string | null): void {
    const changed = this._status !== status || this._connectionId !== connectionId;
    this._status = status;
    this._connectionId = connectionId;

    if (changed) {
      if (this._isLeader && this.sharing) {
        this.post({
          type: "status",
          tabId: this.tabId,
          status,
          connectionId,
        });
      }
      for (const cb of this.statusListeners) {
        cb(status);
      }
      for (const waiter of Array.from(this.statusWaiters)) {
        waiter();
      }
    }
  }

  private setIsLeader(isLeader: boolean): void {
    if (this._isLeader === isLeader) return;
    this._isLeader = isLeader;
    this.opts.onLeaderChange?.(isLeader);
    for (const cb of this.leaderListeners) {
      cb(isLeader);
    }
  }

  private attachDomListeners(): void {
    if (typeof window === "undefined") return;

    this.boundPageHide = () => {
      if (this.sharing && !this.disposed) {
        this.post({ type: "tab-closed", tabId: this.tabId });
      }
    };
    this.boundOnline = () => {
      if (this._isLeader) void this.checkConnectionHealth();
    };
    this.boundVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        if (this._isLeader) {
          void this.checkConnectionHealth();
        } else {
          void this.verifyLeader();
        }
      }
    };

    window.addEventListener("pagehide", this.boundPageHide);
    window.addEventListener("online", this.boundOnline);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.boundVisibility);
    }
  }

  private detachDomListeners(): void {
    if (typeof window === "undefined") return;
    if (this.boundPageHide) window.removeEventListener("pagehide", this.boundPageHide);
    if (this.boundOnline) window.removeEventListener("online", this.boundOnline);
    if (this.boundVisibility && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.boundVisibility);
    }
    this.boundPageHide = null;
    this.boundOnline = null;
    this.boundVisibility = null;
  }
}
