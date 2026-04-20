import type { BrowserTabRecord } from "../types.js";
import { getHostname } from "./url.js";

export function getTabIdsWithHostnameChanges(
  previousTabsById: Map<number, BrowserTabRecord>,
  nextTabs: BrowserTabRecord[]
): number[] {
  const changedTabIds: number[] = [];

  for (const nextTab of nextTabs) {
    const previousTab = previousTabsById.get(nextTab.id);

    if (!previousTab) {
      continue;
    }

    const previousHostname = getHostname(previousTab.url);
    const nextHostname = getHostname(nextTab.url);

    if (previousHostname && nextHostname && previousHostname !== nextHostname) {
      changedTabIds.push(nextTab.id);
    }
  }

  return changedTabIds.sort((left, right) => left - right);
}
