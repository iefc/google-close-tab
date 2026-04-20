import { describe, expect, it } from "vitest";

import {
  buildDomainClusters,
  createRuleSuggestions,
  type BrowserTabRecord
} from "../src/lib/domain-clusters";

describe("buildDomainClusters", () => {
  it("groups tabs by exact hostname across windows and skips non-web tabs", () => {
    const tabs: BrowserTabRecord[] = [
      {
        id: 1,
        windowId: 100,
        title: "Inbox",
        url: "https://mail.google.com/mail/u/0/",
        active: true,
        groupId: -1,
        lastAccessed: 5000
      },
      {
        id: 2,
        windowId: 200,
        title: "Inbox 2",
        url: "https://mail.google.com/mail/u/1/",
        active: false,
        groupId: 12,
        lastAccessed: 3000
      },
      {
        id: 3,
        windowId: 100,
        title: "Docs",
        url: "https://docs.google.com/document/d/123",
        active: false,
        groupId: -1,
        lastAccessed: 7000
      },
      {
        id: 4,
        windowId: 100,
        title: "Chrome Settings",
        url: "chrome://settings/",
        active: false,
        groupId: -1,
        lastAccessed: 9000
      }
    ];

    const usageByTabId = {
      1: { accumulatedActiveMs: 1500 },
      2: { accumulatedActiveMs: 500 },
      3: { accumulatedActiveMs: 3000 }
    };

    const clusters = buildDomainClusters(tabs, usageByTabId);

    expect(clusters).toHaveLength(2);
    expect(clusters[0]).toMatchObject({
      hostname: "docs.google.com",
      count: 1,
      tabIds: [3],
      windowIds: [100],
      groupIds: [],
      sessionActiveMs: 3000,
      lastAccessed: 7000
    });
    expect(clusters[1]).toMatchObject({
      hostname: "mail.google.com",
      count: 2,
      tabIds: [1, 2],
      windowIds: [100, 200],
      groupIds: [12],
      sessionActiveMs: 2000,
      lastAccessed: 5000
    });
  });
});

describe("createRuleSuggestions", () => {
  it("creates suggestions only when hostname count exceeds threshold", () => {
    const tabs: BrowserTabRecord[] = [
      {
        id: 1,
        windowId: 10,
        title: "Issue 1",
        url: "https://github.com/openai/openai/issues/1",
        active: false,
        groupId: -1,
        lastAccessed: 100
      },
      {
        id: 2,
        windowId: 10,
        title: "Issue 2",
        url: "https://github.com/openai/openai/issues/2",
        active: false,
        groupId: -1,
        lastAccessed: 200
      },
      {
        id: 3,
        windowId: 11,
        title: "Issue 3",
        url: "https://github.com/openai/openai/issues/3",
        active: true,
        groupId: -1,
        lastAccessed: 300
      }
    ];

    const clusters = buildDomainClusters(tabs, {});
    const suggestions = createRuleSuggestions(clusters, {
      hostnameMode: "exact",
      threshold: 2,
      action: "suggest_only"
    });

    expect(suggestions).toEqual([
      {
        hostname: "github.com",
        count: 3,
        threshold: 2,
        tabIds: [1, 2, 3]
      }
    ]);
  });
});
