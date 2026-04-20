import { describe, expect, it } from "vitest";

import {
  buildManagerUrl,
  getExtensionOriginFromServiceWorkerUrl,
  getSystemChromePath
} from "../src/lib/extension-smoke";

describe("getExtensionOriginFromServiceWorkerUrl", () => {
  it("extracts extension origin from MV3 service worker URL", () => {
    expect(
      getExtensionOriginFromServiceWorkerUrl("chrome-extension://abcdefghijklmnop/src/background.js")
    ).toBe("chrome-extension://abcdefghijklmnop");
  });
});

describe("buildManagerUrl", () => {
  it("builds manager page URL from extension origin", () => {
    expect(buildManagerUrl("chrome-extension://abcdefghijklmnop")).toBe(
      "chrome-extension://abcdefghijklmnop/manager.html"
    );
  });
});

describe("getSystemChromePath", () => {
  it("prefers explicit env override", () => {
    expect(
      getSystemChromePath({
        CHROME_PATH: "/tmp/fake-chrome"
      })
    ).toBe("/tmp/fake-chrome");
  });
});
