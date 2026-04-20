import { describe, expect, it } from "vitest";

import { findExistingManagerTab } from "../src/lib/manager-tabs";

describe("findExistingManagerTab", () => {
  it("finds manager tab by exact extension URL", () => {
    const managerUrl = "chrome-extension://abc123/manager.html";

    expect(
      findExistingManagerTab(
        [
          { id: 1, url: "https://example.com" },
          { id: 2, url: "chrome-extension://abc123/manager.html" },
          { id: 3, url: "chrome-extension://abc123/manager.html?foo=bar" }
        ],
        managerUrl
      )
    ).toEqual({ id: 2, url: "chrome-extension://abc123/manager.html" });
  });

  it("matches manager tab when same page has query string or hash", () => {
    const managerUrl = "chrome-extension://abc123/manager.html";

    expect(
      findExistingManagerTab(
        [
          { id: 5, url: "chrome-extension://abc123/manager.html#state" },
          { id: 6, url: "chrome-extension://abc123/other.html" }
        ],
        managerUrl
      )
    ).toEqual({ id: 5, url: "chrome-extension://abc123/manager.html#state" });
  });

  it("returns null when manager tab is absent", () => {
    const managerUrl = "chrome-extension://abc123/manager.html";

    expect(
      findExistingManagerTab(
        [{ id: 9, url: "https://example.com" }],
        managerUrl
      )
    ).toBeNull();
  });
});
