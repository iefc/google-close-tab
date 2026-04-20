export interface CloseTabsResult {
  closedTabIds: number[];
  failedTabIds: number[];
}

export async function closeTabsSafely(
  tabIds: number[],
  closeTab: (tabId: number) => Promise<void>
): Promise<CloseTabsResult> {
  const uniqueTabIds = [...new Set(tabIds)];
  const closedTabIds: number[] = [];
  const failedTabIds: number[] = [];

  await Promise.all(
    uniqueTabIds.map(async (tabId) => {
      try {
        await closeTab(tabId);
        closedTabIds.push(tabId);
      } catch {
        failedTabIds.push(tabId);
      }
    })
  );

  closedTabIds.sort((left, right) => left - right);
  failedTabIds.sort((left, right) => left - right);

  return {
    closedTabIds,
    failedTabIds
  };
}
