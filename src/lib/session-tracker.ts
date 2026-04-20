import type {
  IdleState,
  SessionTrackerSnapshot,
  SessionTrackerTab,
  SessionUsage
} from "../types.js";

const DEFAULT_FOCUSED_WINDOW = -1;

export class SessionTracker {
  private readonly now: () => number;
  private tabs = new Map<number, SessionTrackerTab>();
  private usageByTabId = new Map<number, SessionUsage>();
  private focusedWindowId = DEFAULT_FOCUSED_WINDOW;
  private idleState: IdleState = "active";
  private lastTickAt: number;

  constructor(now: () => number, snapshot?: SessionTrackerSnapshot) {
    this.now = now;
    this.lastTickAt = snapshot?.lastTickAt ?? this.now();

    if (snapshot) {
      this.tabs = new Map(snapshot.tabs.map((tab) => [tab.id, tab]));
      this.usageByTabId = new Map(
        Object.entries(snapshot.usageByTabId).map(([tabId, usage]) => [Number(tabId), usage])
      );
      this.focusedWindowId = snapshot.focusedWindowId;
      this.idleState = snapshot.idleState;
    }
  }

  static fromSnapshot(now: () => number, snapshot: SessionTrackerSnapshot): SessionTracker {
    return new SessionTracker(now, snapshot);
  }

  syncTabs(tabs: SessionTrackerTab[]): void {
    this.tick();

    const nextTabs = new Map<number, SessionTrackerTab>(tabs.map((tab) => [tab.id, tab]));

    for (const tabId of this.tabs.keys()) {
      if (!nextTabs.has(tabId)) {
        this.usageByTabId.delete(tabId);
      }
    }

    this.tabs = nextTabs;

    for (const tab of tabs) {
      this.ensureUsage(tab.id);
    }

    this.refreshActiveSessionMarkers();
  }

  upsertTab(tab: SessionTrackerTab): void {
    this.tick();
    this.tabs.set(tab.id, tab);
    this.ensureUsage(tab.id);
    this.refreshActiveSessionMarkers();
  }

  removeTab(tabId: number): void {
    this.tick();
    this.tabs.delete(tabId);
    this.usageByTabId.delete(tabId);
    this.refreshActiveSessionMarkers();
  }

  resetTabUsage(tabId: number): void {
    this.tick();

    if (!this.tabs.has(tabId)) {
      return;
    }

    this.usageByTabId.set(tabId, {
      accumulatedActiveMs: 0,
      activeSince: null,
      lastFocusedAt: null
    });
    this.refreshActiveSessionMarkers();
  }

  setFocusedWindow(windowId: number): void {
    this.tick();
    this.focusedWindowId = windowId;
    this.refreshActiveSessionMarkers();
  }

  setIdleState(nextState: IdleState): void {
    this.tick();
    this.idleState = nextState;
    this.refreshActiveSessionMarkers();
  }

  setActiveTab(tabId: number, windowId: number): void {
    this.tick();

    for (const [id, tab] of this.tabs.entries()) {
      if (tab.windowId === windowId) {
        this.tabs.set(id, {
          ...tab,
          active: id === tabId
        });
      }
    }

    if (!this.tabs.has(tabId)) {
      this.tabs.set(tabId, {
        id: tabId,
        windowId,
        active: true
      });
    }

    this.ensureUsage(tabId);
    this.refreshActiveSessionMarkers();
  }

  getUsageByTabId(): Record<number, SessionUsage> {
    this.tick();

    const result: Record<number, SessionUsage> = {};

    for (const [tabId, usage] of this.usageByTabId.entries()) {
      if (!this.tabs.has(tabId)) {
        continue;
      }

      result[tabId] = { ...usage };
    }

    return result;
  }

  toSnapshot(): SessionTrackerSnapshot {
    this.tick();

    return {
      tabs: [...this.tabs.values()],
      usageByTabId: this.getUsageByTabId(),
      focusedWindowId: this.focusedWindowId,
      idleState: this.idleState,
      lastTickAt: this.lastTickAt
    };
  }

  private tick(): void {
    const currentTime = this.now();
    const elapsed = currentTime - this.lastTickAt;
    const activeTabId = this.getCurrentActiveTabId();

    if (elapsed > 0 && activeTabId !== null) {
      const usage = this.ensureUsage(activeTabId);
      usage.accumulatedActiveMs += elapsed;
      usage.lastFocusedAt = currentTime;
    }

    this.lastTickAt = currentTime;
  }

  private refreshActiveSessionMarkers(): void {
    const activeTabId = this.getCurrentActiveTabId();

    for (const [tabId, usage] of this.usageByTabId.entries()) {
      if (tabId === activeTabId) {
        if (usage.activeSince === null) {
          usage.activeSince = this.lastTickAt;
        }

        usage.lastFocusedAt = this.lastTickAt;
        continue;
      }

      usage.activeSince = null;
    }
  }

  private getCurrentActiveTabId(): number | null {
    if (this.focusedWindowId < 0 || this.idleState !== "active") {
      return null;
    }

    for (const tab of this.tabs.values()) {
      if (tab.windowId === this.focusedWindowId && tab.active) {
        return tab.id;
      }
    }

    return null;
  }

  private ensureUsage(tabId: number): SessionUsage {
    const existing = this.usageByTabId.get(tabId);

    if (existing) {
      return existing;
    }

    const usage: SessionUsage = {
      accumulatedActiveMs: 0,
      activeSince: null,
      lastFocusedAt: null
    };

    this.usageByTabId.set(tabId, usage);
    return usage;
  }
}
