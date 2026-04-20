export interface ManagerTabCandidate {
  id?: number;
  url?: string;
}

export function findExistingManagerTab(
  tabs: ManagerTabCandidate[],
  managerUrl: string
): ManagerTabCandidate | null {
  const target = normalizeManagerUrl(managerUrl);

  for (const tab of tabs) {
    if (!tab.url) {
      continue;
    }

    if (normalizeManagerUrl(tab.url) === target) {
      return tab;
    }
  }

  return null;
}

function normalizeManagerUrl(url: string): string {
  const parsed = new URL(url);
  return `${parsed.origin}${parsed.pathname}`;
}
