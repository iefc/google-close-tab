import { formatLastAccessed } from "./lib/formatters.js";
import { formatCloseTabsFeedback } from "./lib/manager-feedback.js";
import type { DomainCluster, ManagerRequest, ManagerResponse, ManagerSnapshot } from "./types.js";

const CLUSTERS_PER_PAGE = 6;
const selectedTabIds = new Set<number>();
let currentPage = 1;
let currentSnapshot: ManagerSnapshot | null = null;

const elements = {
  refreshButton: document.querySelector<HTMLButtonElement>("#refresh-button"),
  prevPageButton: document.querySelector<HTMLButtonElement>("#prev-page"),
  nextPageButton: document.querySelector<HTMLButtonElement>("#next-page"),
  paginationSummary: document.querySelector<HTMLElement>("#pagination-summary"),
  trackedTabs: document.querySelector<HTMLElement>("#tracked-tabs"),
  trackedDomains: document.querySelector<HTMLElement>("#tracked-domains"),
  clusters: document.querySelector<HTMLElement>("#clusters"),
  updatedAt: document.querySelector<HTMLElement>("#updated-at"),
  status: document.querySelector<HTMLElement>("#status")
};

initialize().catch((error) => {
  renderStatus(error instanceof Error ? error.message : "Failed to load.");
});

async function initialize(): Promise<void> {
  bindEvents();

  if (!document.hidden) {
    await refreshSnapshot(false, true);
  }
}

function bindEvents(): void {
  elements.refreshButton?.addEventListener("click", () => {
    void refreshSnapshot(true, true);
  });

  elements.prevPageButton?.addEventListener("click", () => {
    updatePage(-1);
  });

  elements.nextPageButton?.addEventListener("click", () => {
    updatePage(1);
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      void refreshSnapshot(true, false);
    }
  });
}

async function refreshSnapshot(keepSelection = false, showBusyState = false): Promise<void> {
  if (showBusyState) {
    renderStatus("Refreshing snapshot...");
  }
  const response = await sendMessage({
    type: "getSnapshot"
  });

  if (!response.ok) {
    renderStatus(response.error);
    return;
  }

  if (!keepSelection) {
    selectedTabIds.clear();
  } else {
    pruneSelection(response.snapshot);
  }

  renderSnapshot(response.snapshot);

  if (showBusyState) {
    renderStatus("Ready.");
  }
}

async function closeSelectedTabs(tabIds: number[]): Promise<void> {
  if (tabIds.length === 0) {
    renderStatus("Select tabs in card first.");
    return;
  }

  const confirmed = window.confirm(`Close ${tabIds.length} selected tab(s)?`);

  if (!confirmed) {
    return;
  }

  renderStatus("Closing tabs...");
  const response = await sendMessage({
    type: "closeTabs",
    tabIds
  });

  if (!response.ok) {
    renderStatus(response.error);
    return;
  }

  for (const tabId of tabIds) {
    selectedTabIds.delete(tabId);
  }

  pruneSelection(response.snapshot);
  renderSnapshot(response.snapshot);
  renderStatus(
    formatCloseTabsFeedback({
      closedCount: response.operation?.closedCount ?? 0,
      failedCount: response.operation?.failedCount ?? 0
    })
  );
}

async function createGroup(cluster: DomainCluster): Promise<void> {
  renderStatus(`Grouping ${cluster.hostname}...`);
  const response = await sendMessage({
    type: "groupTabs",
    tabIds: cluster.tabIds,
    title: cluster.hostname
  });

  if (!response.ok) {
    renderStatus(response.error);
    return;
  }

  pruneSelection(response.snapshot);
  renderSnapshot(response.snapshot);
  renderStatus("Native tab groups created.");
}

function renderSnapshot(snapshot: ManagerSnapshot): void {
  currentSnapshot = snapshot;
  currentPage = clampPage(currentPage, snapshot.clusters.length);

  if (elements.trackedTabs) {
    elements.trackedTabs.textContent = String(snapshot.trackedTabCount);
  }

  if (elements.trackedDomains) {
    elements.trackedDomains.textContent = String(snapshot.trackedDomainCount);
  }

  if (elements.updatedAt) {
    elements.updatedAt.textContent = new Date(snapshot.updatedAt).toLocaleTimeString();
  }

  renderPagination(snapshot);
  renderClusters(snapshot);
}

function renderClusters(snapshot: ManagerSnapshot): void {
  if (!elements.clusters) {
    return;
  }

  if (snapshot.clusters.length === 0) {
    elements.clusters.innerHTML = `
      <div class="empty-card">
        <strong>No trackable tabs.</strong>
        <span>Open regular http/https tabs to start clustering.</span>
      </div>
    `;
    return;
  }

  const visibleClusters = getVisibleClusters(snapshot);

  elements.clusters.innerHTML = visibleClusters
    .map((cluster) => {
      const allSelected = cluster.tabIds.every((tabId) => selectedTabIds.has(tabId));
      const selectedCount = cluster.tabIds.filter((tabId) => selectedTabIds.has(tabId)).length;
      const overThreshold = cluster.count > snapshot.ruleConfig.threshold;
      const groupedLabel =
        cluster.groupIds.length > 0
          ? `${cluster.groupIds.length} native group${cluster.groupIds.length === 1 ? "" : "s"}`
          : "No native groups";

      return `
        <section class="cluster-card" data-hostname="${escapeHtml(cluster.hostname)}">
          <header class="cluster-head">
            <div class="cluster-title">
              <label class="cluster-select">
                <input
                  type="checkbox"
                  data-role="cluster-checkbox"
                  data-hostname="${escapeHtml(cluster.hostname)}"
                  ${allSelected ? "checked" : ""}
                />
                <div>
                  <span class="cluster-host">${escapeHtml(cluster.hostname)}</span>
                  <p class="cluster-subline">Last access ${formatLastAccessed(cluster.lastAccessed)}</p>
                  <div class="cluster-signals">
                    ${overThreshold ? `<span class="signal-pill alert">${cluster.count - snapshot.ruleConfig.threshold} over threshold</span>` : ""}
                    <span class="signal-pill">${escapeHtml(groupedLabel)}</span>
                  </div>
                </div>
              </label>
            </div>
          </header>

          <div class="tab-list">
            ${cluster.tabs
              .map(
                (tab) => `
                  <label class="tab-row">
                    <input
                      type="checkbox"
                      data-role="tab-checkbox"
                      data-tab-id="${tab.id}"
                      data-hostname="${escapeAttribute(cluster.hostname)}"
                      ${selectedTabIds.has(tab.id) ? "checked" : ""}
                    />
                    <div class="tab-favicon">
                      ${tab.favIconUrl ? `<img src="${escapeAttribute(tab.favIconUrl)}" alt="" />` : "<span>•</span>"}
                    </div>
                    <div class="tab-content">
                      <strong class="tab-title">${escapeHtml(tab.title)}</strong>
                      <span class="tab-url">${escapeHtml(tab.url)}</span>
                    </div>
                  </label>
                `
              )
              .join("")}
          </div>

          <div class="card-actions">
            <span class="card-selection">${selectedCount} selected in this card</span>
            <div class="card-action-row">
              <button
                class="secondary-button"
                data-role="group-button"
                data-hostname="${escapeHtml(cluster.hostname)}"
              >
                Create group
              </button>
              <button
                class="danger-button"
                data-role="close-cluster-button"
                data-hostname="${escapeHtml(cluster.hostname)}"
                ${selectedCount === 0 ? "disabled" : ""}
              >
                Close selected
              </button>
            </div>
          </div>
        </section>
      `;
    })
    .join("");

  bindClusterEvents(snapshot);
  syncClusterCheckboxes(snapshot);
}

function renderPagination(snapshot: ManagerSnapshot): void {
  const totalClusters = snapshot.clusters.length;
  const totalPages = getTotalPages(totalClusters);
  const startIndex = totalClusters === 0 ? 0 : (currentPage - 1) * CLUSTERS_PER_PAGE + 1;
  const endIndex = Math.min(currentPage * CLUSTERS_PER_PAGE, totalClusters);

  if (elements.paginationSummary) {
    elements.paginationSummary.textContent =
      totalClusters === 0
        ? "0 domains"
        : `${startIndex}-${endIndex} of ${totalClusters} domains · page ${currentPage}/${totalPages}`;
  }

  if (elements.prevPageButton) {
    elements.prevPageButton.disabled = currentPage <= 1;
  }

  if (elements.nextPageButton) {
    elements.nextPageButton.disabled = currentPage >= totalPages;
  }
}

function bindClusterEvents(snapshot: ManagerSnapshot): void {
  document.querySelectorAll<HTMLInputElement>('[data-role="tab-checkbox"]').forEach((input) => {
    input.addEventListener("change", () => {
      const tabId = Number(input.dataset.tabId);
      const hostname = input.dataset.hostname;

      if (input.checked) {
        selectedTabIds.add(tabId);
      } else {
        selectedTabIds.delete(tabId);
      }

      syncClusterCheckboxes(snapshot);

      if (hostname) {
        renderClusterSelectionState(snapshot, hostname);
      }
    });
  });

  document.querySelectorAll<HTMLInputElement>('[data-role="cluster-checkbox"]').forEach((input) => {
    input.addEventListener("change", () => {
      const hostname = input.dataset.hostname;

      if (!hostname) {
        return;
      }

      const cluster = snapshot.clusters.find((entry) => entry.hostname === hostname);

      if (!cluster) {
        return;
      }

      for (const tabId of cluster.tabIds) {
        if (input.checked) {
          selectedTabIds.add(tabId);
        } else {
          selectedTabIds.delete(tabId);
        }
      }

      document.querySelectorAll<HTMLInputElement>('[data-role="tab-checkbox"]').forEach((tabInput) => {
        if (tabInput.dataset.hostname === hostname) {
          tabInput.checked = input.checked;
        }
      });

      renderClusterSelectionState(snapshot, hostname);
      syncClusterCheckboxes(snapshot);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-role="group-button"]').forEach((button) => {
    button.addEventListener("click", () => {
      const hostname = button.dataset.hostname;

      if (!hostname) {
        return;
      }

      const cluster = snapshot.clusters.find((entry) => entry.hostname === hostname);

      if (cluster) {
        void createGroup(cluster);
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-role="close-cluster-button"]').forEach((button) => {
    button.addEventListener("click", () => {
      const hostname = button.dataset.hostname;

      if (!hostname) {
        return;
      }

      const cluster = snapshot.clusters.find((entry) => entry.hostname === hostname);

      if (!cluster) {
        return;
      }

      const selectedTabIdsInCluster = cluster.tabIds.filter((tabId) => selectedTabIds.has(tabId));
      void closeSelectedTabs(selectedTabIdsInCluster);
    });
  });
}

function syncClusterCheckboxes(snapshot: ManagerSnapshot): void {
  document.querySelectorAll<HTMLInputElement>('[data-role="cluster-checkbox"]').forEach((input) => {
    const hostname = input.dataset.hostname;
    const cluster = snapshot.clusters.find((entry) => entry.hostname === hostname);

    if (!cluster) {
      return;
    }

    const allSelected = cluster.tabIds.every((tabId) => selectedTabIds.has(tabId));
    const someSelected = cluster.tabIds.some((tabId) => selectedTabIds.has(tabId));

    input.checked = allSelected;
    input.indeterminate = someSelected && !allSelected;
  });
}

function renderClusterSelectionState(snapshot: ManagerSnapshot, hostname: string): void {
  const cluster = snapshot.clusters.find((entry) => entry.hostname === hostname);
  const card = findClusterCard(hostname);

  if (!cluster || !card) {
    return;
  }

  const selectedCount = cluster.tabIds.filter((tabId) => selectedTabIds.has(tabId)).length;
  const selectionLabel = card.querySelector<HTMLElement>(".card-selection");
  const closeButton = card.querySelector<HTMLButtonElement>('[data-role="close-cluster-button"]');

  if (selectionLabel) {
    selectionLabel.textContent = `${selectedCount} selected in this card`;
  }

  if (closeButton) {
    closeButton.disabled = selectedCount === 0;
  }
}

function updatePage(delta: number): void {
  if (!currentSnapshot) {
    return;
  }

  const nextPage = clampPage(currentPage + delta, currentSnapshot.clusters.length);

  if (nextPage === currentPage) {
    return;
  }

  currentPage = nextPage;
  renderSnapshot(currentSnapshot);
}

function getVisibleClusters(snapshot: ManagerSnapshot): DomainCluster[] {
  const startIndex = (currentPage - 1) * CLUSTERS_PER_PAGE;
  return snapshot.clusters.slice(startIndex, startIndex + CLUSTERS_PER_PAGE);
}

function getTotalPages(totalClusters: number): number {
  return Math.max(1, Math.ceil(totalClusters / CLUSTERS_PER_PAGE));
}

function clampPage(page: number, totalClusters: number): number {
  return Math.min(Math.max(1, page), getTotalPages(totalClusters));
}

function findClusterCard(hostname: string): HTMLElement | null {
  for (const card of document.querySelectorAll<HTMLElement>(".cluster-card")) {
    if (card.dataset.hostname === hostname) {
      return card;
    }
  }

  return null;
}

function pruneSelection(snapshot: ManagerSnapshot): void {
  const availableTabIds = new Set(snapshot.clusters.flatMap((cluster) => cluster.tabIds));

  for (const tabId of [...selectedTabIds]) {
    if (!availableTabIds.has(tabId)) {
      selectedTabIds.delete(tabId);
    }
  }
}

function renderStatus(message: string): void {
  if (elements.status) {
    elements.status.textContent = message;
  }
}

async function sendMessage(message: ManagerRequest): Promise<ManagerResponse> {
  return (await chrome.runtime.sendMessage(message)) as ManagerResponse;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttribute(value: string): string {
  return escapeHtml(value);
}
