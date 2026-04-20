import { describe, expect, it } from "vitest";

import { closeTabsSafely } from "../src/lib/tab-actions";

describe("closeTabsSafely", () => {
  it("continues closing remaining tabs when one tab remove call fails", async () => {
    const closed: number[] = [];

    const result = await closeTabsSafely([1, 2, 3], async (tabId) => {
      if (tabId === 2) {
        throw new Error("No tab with id: 2.");
      }

      closed.push(tabId);
    });

    expect(closed).toEqual([1, 3]);
    expect(result).toEqual({
      closedTabIds: [1, 3],
      failedTabIds: [2]
    });
  });
});
