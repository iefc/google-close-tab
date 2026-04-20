import { describe, expect, it } from "vitest";

import { SessionTracker } from "../src/lib/session-tracker";

const WINDOW_ID_NONE = -1;

describe("SessionTracker", () => {
  it("accumulates active time only for focused active tab", () => {
    let now = 0;
    const tracker = new SessionTracker(() => now);

    tracker.syncTabs([
      { id: 1, windowId: 10, active: true },
      { id: 2, windowId: 10, active: false }
    ]);
    tracker.setFocusedWindow(10);
    tracker.setIdleState("active");

    now = 1_200;
    tracker.setActiveTab(2, 10);

    expect(tracker.getUsageByTabId()).toMatchObject({
      1: {
        accumulatedActiveMs: 1200
      },
      2: {
        accumulatedActiveMs: 0
      }
    });
  });

  it("pauses accumulation when browser loses focus or user goes idle", () => {
    let now = 0;
    const tracker = new SessionTracker(() => now);

    tracker.syncTabs([{ id: 9, windowId: 20, active: true }]);
    tracker.setFocusedWindow(20);
    tracker.setIdleState("active");

    now = 500;
    tracker.setFocusedWindow(WINDOW_ID_NONE);

    now = 2_000;
    tracker.setFocusedWindow(20);
    tracker.setIdleState("idle");

    now = 4_000;
    tracker.setIdleState("active");

    now = 4_600;
    tracker.syncTabs([{ id: 9, windowId: 20, active: true }]);

    expect(tracker.getUsageByTabId()).toMatchObject({
      9: {
        accumulatedActiveMs: 1100
      }
    });
  });

  it("removes tab state when tab closes", () => {
    let now = 0;
    const tracker = new SessionTracker(() => now);

    tracker.syncTabs([{ id: 5, windowId: 30, active: true }]);
    tracker.setFocusedWindow(30);
    tracker.setIdleState("active");

    now = 250;
    tracker.removeTab(5);

    expect(tracker.getUsageByTabId()).toEqual({});
  });

  it("resets tab usage when tracked tab navigates to different hostname", () => {
    let now = 0;
    const tracker = new SessionTracker(() => now);

    tracker.syncTabs([{ id: 7, windowId: 90, active: true }]);
    tracker.setFocusedWindow(90);
    tracker.setIdleState("active");

    now = 1000;
    tracker.resetTabUsage(7);

    expect(tracker.getUsageByTabId()).toMatchObject({
      7: {
        accumulatedActiveMs: 0,
        activeSince: 1000
      }
    });

    now = 1600;
    tracker.syncTabs([{ id: 7, windowId: 90, active: true }]);

    expect(tracker.getUsageByTabId()).toMatchObject({
      7: {
        accumulatedActiveMs: 600
      }
    });
  });
});
