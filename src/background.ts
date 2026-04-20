import { buildDomainClusters, createRuleSuggestions } from "./lib/domain-clusters.js";
import { findExistingManagerTab } from "./lib/manager-tabs.js";
import { SessionTracker } from "./lib/session-tracker.js";
import { getTabIdsWithHostnameChanges } from "./lib/tab-state.js";
import { closeTabsSafely } from "./lib/tab-actions.js";
import { createTaskCoalescer } from "./lib/task-coalescer.js";
import { isTrackableUrl } from "./lib/url.js";
import type {
  BrowserTabRecord,
  GroupSnapshot,
  IdleState,
  ManagerRequest,
  ManagerResponse,
  ManagerSnapshot,
  RuleConfig,
  SessionTrackerSnapshot
} from "./types.js";

const WINDOW_ID_NONE = -1;
// Keep session recovery accurate enough without turning manager polling into frequent storage writes.
const STATE_FLUSH_DELAY_MS = 10_000;
const SESSION_STATE_KEY = "sessionState";
const DEFAULT_RULE_CONFIG: RuleConfig = {
  hostnameMode: "exact",
  threshold: 5,
  action: "suggest_only"
};

interface PersistedSessionState {
  tabs: BrowserTabRecord[];
  tracker: SessionTrackerSnapshot;
}

let tracker = new SessionTracker(() => Date.now());
let tabsById = new Map<number, BrowserTabRecord>();
let ruleConfig = DEFAULT_RULE_CONFIG;
let initPromise: Promise<void> | null = null;
const stateFlushCoalescer = createTaskCoalescer(async () => {
  await persistSession();
}, STATE_FLUSH_DELAY_MS);

chrome.action.onClicked.addListener(() => {
  void openManagerPage();
});

chrome.runtime.onMessage.addListener((message: ManagerRequest, _sender, sendResponse) => {
  void handleMessage(message).then(sendResponse);
  return true;
});

async function handleMessage(message: ManagerRequest): Promise<ManagerResponse> {
  try {
    await initialize();

    switch (message.type) {
      case "getSnapshot":
        await syncFromBrowser();
        stateFlushCoalescer.schedule();
        return {
          ok: true,
          snapshot: await buildSnapshot()
        };
      case "groupTabs":
        await groupTabsByWindow(message.tabIds, message.title);
        await syncFromBrowser();
        await stateFlushCoalescer.flush();
        return {
          ok: true,
            snapshot: await buildSnapshot()
          };
      case "closeTabs":
        let operation:
          | {
              closedCount: number;
              failedCount: number;
            }
          | undefined;

        if (message.tabIds.length > 0) {
          const result = await closeTabsSafely(message.tabIds, async (tabId) => {
            await chrome.tabs.remove(tabId);
          });
          operation = {
            closedCount: result.closedTabIds.length,
            failedCount: result.failedTabIds.length
          };
        }

        await syncFromBrowser();
        await stateFlushCoalescer.flush();
        return {
          ok: true,
          snapshot: await buildSnapshot(),
          operation
        };
      default:
        return {
          ok: false,
          error: "Unsupported message."
        };
    }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}

async function initialize(): Promise<void> {
  if (!initPromise) {
    initPromise = initializeInternal();
  }

  await initPromise;
}

async function initializeInternal(): Promise<void> {
  const storedSession = await chrome.storage.session.get(SESSION_STATE_KEY);

  const persisted = storedSession[SESSION_STATE_KEY] as PersistedSessionState | undefined;

  if (persisted?.tracker) {
    tracker = SessionTracker.fromSnapshot(() => Date.now(), persisted.tracker);
    tabsById = new Map((persisted.tabs ?? []).map((tab) => [tab.id, tab]));
  }
}

async function syncFromBrowser(): Promise<void> {
  const previousTabsById = tabsById;
  const [chromeTabs, focusedWindowId, idleState] = await Promise.all([
    chrome.tabs.query({}),
    getFocusedWindowId(),
    getIdleState()
  ]);

  const normalizedTabs = chromeTabs
    .map(normalizeTab)
    .filter((tab): tab is BrowserTabRecord => tab !== null);
  const changedHostnameTabIds = getTabIdsWithHostnameChanges(previousTabsById, normalizedTabs);

  tabsById = new Map(normalizedTabs.map((tab) => [tab.id, tab]));
  tracker.syncTabs(
    normalizedTabs.map((tab) => ({
      id: tab.id,
      windowId: tab.windowId,
      active: tab.active
    }))
  );

  for (const tabId of changedHostnameTabIds) {
    tracker.resetTabUsage(tabId);
  }

  tracker.setFocusedWindow(focusedWindowId);
  tracker.setIdleState(idleState);
}

async function buildSnapshot(): Promise<ManagerSnapshot> {
  const groups = await chrome.tabGroups.query({});
  const groupsById: Record<number, GroupSnapshot> = {};

  for (const group of groups) {
    groupsById[group.id] = {
      id: group.id,
      title: group.title ?? "",
      color: group.color,
      collapsed: group.collapsed,
      windowId: group.windowId
    };
  }

  const usageByTabId = tracker.getUsageByTabId();
  const tabs = [...tabsById.values()];
  const clusters = buildDomainClusters(tabs, usageByTabId, groupsById);

  return {
    updatedAt: Date.now(),
    ruleConfig,
    trackedTabCount: tabs.length,
    trackedDomainCount: clusters.length,
    suggestions: createRuleSuggestions(clusters, ruleConfig),
    clusters
  };
}

async function openManagerPage(): Promise<void> {
  const managerUrl = chrome.runtime.getURL("manager.html");
  const tabs = await chrome.tabs.query({});
  const existingTab = findExistingManagerTab(tabs, managerUrl);

  if (typeof existingTab?.id === "number") {
    await chrome.tabs.update(existingTab.id, { active: true });

    const windowId = tabs.find((tab) => tab.id === existingTab.id)?.windowId;

    if (typeof windowId === "number") {
      await chrome.windows.update(windowId, { focused: true });
    }

    return;
  }

  await chrome.tabs.create({
    url: managerUrl
  });
}

async function groupTabsByWindow(tabIds: number[], title: string): Promise<void> {
  const tabsByWindow = new Map<number, number[]>();

  for (const tabId of tabIds) {
    const tab = tabsById.get(tabId);

    if (!tab) {
      continue;
    }

    const ids = tabsByWindow.get(tab.windowId) ?? [];
    ids.push(tabId);
    tabsByWindow.set(tab.windowId, ids);
  }

  const safeTitle = title.trim().slice(0, 80);

  for (const ids of tabsByWindow.values()) {
    if (ids.length === 0) {
      continue;
    }

    const [firstId, ...restIds] = ids;
    const groupId = await chrome.tabs.group({
      tabIds: restIds.length > 0 ? [firstId, ...restIds] : firstId
    });

    if (safeTitle) {
      await chrome.tabGroups.update(groupId, {
        title: safeTitle,
        collapsed: false
      });
    }
  }
}

async function persistSession(): Promise<void> {
  await chrome.storage.session.set({
    [SESSION_STATE_KEY]: {
      tabs: [...tabsById.values()],
      tracker: tracker.toSnapshot()
    } satisfies PersistedSessionState
  });
}

function normalizeTab(tab: chrome.tabs.Tab): BrowserTabRecord | null {
  const url = tab.url ?? tab.pendingUrl ?? "";

  if (
    tab.incognito ||
    typeof tab.id !== "number" ||
    typeof tab.windowId !== "number" ||
    !isTrackableUrl(url)
  ) {
    return null;
  }

  return {
    id: tab.id,
    windowId: tab.windowId,
    title: tab.title ?? "(untitled tab)",
    url,
    active: Boolean(tab.active),
    groupId: typeof tab.groupId === "number" ? tab.groupId : -1,
    lastAccessed: typeof tab.lastAccessed === "number" ? tab.lastAccessed : 0,
    favIconUrl: tab.favIconUrl
  };
}

async function getFocusedWindowId(): Promise<number> {
  try {
    const window = await chrome.windows.getLastFocused();
    return typeof window.id === "number" ? window.id : WINDOW_ID_NONE;
  } catch {
    return WINDOW_ID_NONE;
  }
}

async function getIdleState(): Promise<IdleState> {
  try {
    return (await chrome.idle.queryState(60)) as IdleState;
  } catch {
    return "active";
  }
}
