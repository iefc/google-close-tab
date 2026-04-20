import { describe, expect, it } from "vitest";

import {
  findHighFrequencyBackgroundListeners,
  findExtensionlessRelativeImports,
  validateBuildArtifacts
} from "../src/lib/build-validation";

describe("validateBuildArtifacts", () => {
  it("fails when manifest assets or manager references are missing", () => {
    const errors = validateBuildArtifacts({
      filePaths: new Set(["manifest.json", "manager.html", "src/background.js", "src/manager.js"]),
      manifest: {
        background: {
          service_worker: "src/background.js"
        },
        action: {
          default_icon: {
            "16": "icons/icon-16.png"
          }
        },
        icons: {
          "16": "icons/icon-16.png",
          "32": "icons/icon-32.png"
        }
      },
      managerHtml: `
        <html>
          <head><link rel="stylesheet" href="./manager.css" /></head>
          <body><script type="module" src="./src/manager.js"></script></body>
        </html>
      `
    });

    expect(errors).toEqual([
      "Missing icon asset: icons/icon-16.png",
      "Missing icon asset: icons/icon-32.png",
      "Missing manager asset: manager.css"
    ]);
  });

  it("passes when manifest and manager HTML point to existing dist assets", () => {
    const errors = validateBuildArtifacts({
      filePaths: new Set([
        "manifest.json",
        "manager.html",
        "manager.css",
        "src/background.js",
        "src/manager.js",
        "icons/icon-16.png",
        "icons/icon-32.png",
        "icons/icon-48.png",
        "icons/icon-128.png"
      ]),
      manifest: {
        background: {
          service_worker: "src/background.js"
        },
        action: {
          default_icon: {
            "16": "icons/icon-16.png",
            "32": "icons/icon-32.png"
          }
        },
        icons: {
          "16": "icons/icon-16.png",
          "32": "icons/icon-32.png",
          "48": "icons/icon-48.png",
          "128": "icons/icon-128.png"
        }
      },
      managerHtml: `
        <html>
          <head><link rel="stylesheet" href="./manager.css" /></head>
          <body><script type="module" src="./src/manager.js"></script></body>
        </html>
      `
    });

    expect(errors).toEqual([]);
  });
});

describe("findExtensionlessRelativeImports", () => {
  it("detects browser-incompatible relative imports without .js extension", () => {
    expect(
      findExtensionlessRelativeImports(`
        import { foo } from "./lib/foo";
        export * from "../bar";
        import "./ok.css";
        import thing from "./with-js.js";
      `)
    ).toEqual(["./lib/foo", "../bar"]);
  });
});

describe("findHighFrequencyBackgroundListeners", () => {
  it("flags hot-path browser listeners in the background worker", () => {
    expect(
      findHighFrequencyBackgroundListeners(`
        chrome.runtime.onMessage.addListener(() => {});
        chrome.tabs.onUpdated.addListener(() => {});
        chrome.windows.onFocusChanged.addListener(() => {});
      `)
    ).toEqual([
      "chrome.tabs.onUpdated.addListener",
      "chrome.windows.onFocusChanged.addListener"
    ]);
  });

  it("ignores allowed low-frequency background entry points", () => {
    expect(
      findHighFrequencyBackgroundListeners(`
        chrome.action.onClicked.addListener(() => {});
        chrome.runtime.onMessage.addListener(() => {});
      `)
    ).toEqual([]);
  });
});
