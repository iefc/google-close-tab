export type IdleState = "active" | "idle" | "locked";
export type HostnameMode = "exact";
export type BulkAction = "close";

export interface RuleConfig {
  hostnameMode: HostnameMode;
  threshold: number;
  action: "suggest_only";
}

export interface SessionUsage {
  accumulatedActiveMs: number;
  activeSince: number | null;
  lastFocusedAt: number | null;
}

export interface TabUsageSnapshot extends SessionUsage {}

export interface BrowserTabRecord {
  id: number;
  windowId: number;
  title: string;
  url: string;
  active: boolean;
  groupId: number;
  lastAccessed: number;
  favIconUrl?: string;
}

export interface ClusterTabRecord extends BrowserTabRecord {
  sessionActiveMs: number;
  groupTitle: string | null;
  groupColor: chrome.tabGroups.TabGroup["color"] | null;
}

export interface DomainCluster {
  hostname: string;
  tabIds: number[];
  windowIds: number[];
  count: number;
  groupIds: number[];
  sessionActiveMs: number;
  lastAccessed: number;
  tabs: ClusterTabRecord[];
}

export interface RuleSuggestion {
  hostname: string;
  count: number;
  threshold: number;
  tabIds: number[];
}

export interface SessionTrackerTab {
  id: number;
  windowId: number;
  active: boolean;
}

export interface SessionTrackerSnapshot {
  tabs: SessionTrackerTab[];
  usageByTabId: Record<number, SessionUsage>;
  focusedWindowId: number;
  idleState: IdleState;
  lastTickAt: number;
}

export interface GroupSnapshot {
  id: number;
  title: string;
  color: chrome.tabGroups.TabGroup["color"];
  collapsed: boolean;
  windowId: number;
}

export interface ManagerSnapshot {
  updatedAt: number;
  ruleConfig: RuleConfig;
  trackedTabCount: number;
  trackedDomainCount: number;
  suggestions: RuleSuggestion[];
  clusters: DomainCluster[];
}

export type ManagerRequest =
  | { type: "getSnapshot" }
  | { type: "groupTabs"; tabIds: number[]; title: string }
  | { type: "closeTabs"; tabIds: number[] };

export type ManagerResponse =
  | {
      ok: true;
      snapshot: ManagerSnapshot;
      operation?: {
        closedCount?: number;
        failedCount?: number;
      };
    }
  | { ok: false; error: string };
