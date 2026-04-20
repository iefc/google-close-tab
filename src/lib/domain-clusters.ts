import type {
  BrowserTabRecord,
  ClusterTabRecord,
  DomainCluster,
  GroupSnapshot,
  RuleConfig,
  RuleSuggestion,
  SessionUsage
} from "../types.js";
import { getHostname } from "./url.js";

export type { BrowserTabRecord } from "../types.js";

export function buildDomainClusters(
  tabs: BrowserTabRecord[],
  usageByTabId: Record<number, Pick<SessionUsage, "accumulatedActiveMs">>,
  groupsById: Record<number, GroupSnapshot> = {}
): DomainCluster[] {
  const byHostname = new Map<string, DomainCluster>();

  for (const tab of tabs) {
    const hostname = getHostname(tab.url);

    if (!hostname) {
      continue;
    }

    const usageMs = usageByTabId[tab.id]?.accumulatedActiveMs ?? 0;
    const group = tab.groupId >= 0 ? groupsById[tab.groupId] : undefined;
    const clusterTab: ClusterTabRecord = {
      ...tab,
      sessionActiveMs: usageMs,
      groupTitle: group?.title ?? null,
      groupColor: group?.color ?? null
    };

    const existing = byHostname.get(hostname);

    if (existing) {
      existing.count += 1;
      existing.tabIds.push(tab.id);
      existing.tabs.push(clusterTab);
      existing.sessionActiveMs += usageMs;
      existing.lastAccessed = Math.max(existing.lastAccessed, tab.lastAccessed);

      if (!existing.windowIds.includes(tab.windowId)) {
        existing.windowIds.push(tab.windowId);
      }

      if (tab.groupId >= 0 && !existing.groupIds.includes(tab.groupId)) {
        existing.groupIds.push(tab.groupId);
      }

      continue;
    }

    byHostname.set(hostname, {
      hostname,
      tabIds: [tab.id],
      windowIds: [tab.windowId],
      count: 1,
      groupIds: tab.groupId >= 0 ? [tab.groupId] : [],
      sessionActiveMs: usageMs,
      lastAccessed: tab.lastAccessed,
      tabs: [clusterTab]
    });
  }

  return [...byHostname.values()]
    .map((cluster) => ({
      ...cluster,
      windowIds: [...cluster.windowIds].sort((left, right) => left - right),
      groupIds: [...cluster.groupIds].sort((left, right) => left - right),
      tabs: [...cluster.tabs].sort((left, right) => {
        if (right.sessionActiveMs !== left.sessionActiveMs) {
          return right.sessionActiveMs - left.sessionActiveMs;
        }

        if (right.lastAccessed !== left.lastAccessed) {
          return right.lastAccessed - left.lastAccessed;
        }

        return left.id - right.id;
      })
    }))
    .sort((left, right) => {
      if (right.sessionActiveMs !== left.sessionActiveMs) {
        return right.sessionActiveMs - left.sessionActiveMs;
      }

      if (right.count !== left.count) {
        return right.count - left.count;
      }

      if (right.lastAccessed !== left.lastAccessed) {
        return right.lastAccessed - left.lastAccessed;
      }

      return left.hostname.localeCompare(right.hostname);
    });
}

export function createRuleSuggestions(
  clusters: DomainCluster[],
  ruleConfig: RuleConfig
): RuleSuggestion[] {
  if (ruleConfig.hostnameMode !== "exact" || ruleConfig.action !== "suggest_only") {
    return [];
  }

  return clusters
    .filter((cluster) => cluster.count > ruleConfig.threshold)
    .map((cluster) => ({
      hostname: cluster.hostname,
      count: cluster.count,
      threshold: ruleConfig.threshold,
      tabIds: [...cluster.tabIds]
    }))
    .sort((left, right) => right.count - left.count || left.hostname.localeCompare(right.hostname));
}
