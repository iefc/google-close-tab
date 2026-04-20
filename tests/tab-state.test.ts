import { describe, expect, it } from "vitest";

import { getTabIdsWithHostnameChanges } from "../src/lib/tab-state";
import type { BrowserTabRecord } from "../src/types";

describe("getTabIdsWithHostnameChanges", () => {
  it("returns only tracked tabs whose exact hostname changed", () => {
    const previousTabs = new Map<number, BrowserTabRecord>([
      [
        1,
        {
          id: 1,
          windowId: 10,
          title: "Inbox",
          url: "https://mail.google.com/mail/u/0/",
          active: true,
          groupId: -1,
          lastAccessed: 100
        }
      ],
      [
        2,
        {
          id: 2,
          windowId: 10,
          title: "Repo",
          url: "https://github.com/openai/openai",
          active: false,
          groupId: -1,
          lastAccessed: 200
        }
      ]
    ]);

    const nextTabs: BrowserTabRecord[] = [
      {
        id: 1,
        windowId: 10,
        title: "Docs",
        url: "https://docs.google.com/document/d/123",
        active: true,
        groupId: -1,
        lastAccessed: 300
      },
      {
        id: 2,
        windowId: 10,
        title: "Repo issues",
        url: "https://github.com/openai/openai/issues",
        active: false,
        groupId: -1,
        lastAccessed: 400
      }
    ];

    expect(getTabIdsWithHostnameChanges(previousTabs, nextTabs)).toEqual([1]);
  });
});
