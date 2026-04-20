import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

import { chromium } from "playwright";

import {
  buildManagerUrl,
  getExtensionOriginFromServiceWorkerUrl
} from "../dist/src/lib/extension-smoke.js";

const root = resolve(import.meta.dirname, "..");
const extensionPath = resolve(root, "dist");
const userDataDir = await mkdtemp(resolve(tmpdir(), "close-tab-smoke-"));
let context;

try {
  context = await chromium.launchPersistentContext(userDataDir, {
    channel: "chromium",
    headless: true,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`
    ]
  });
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);

  throw new Error(
    `Failed to launch Playwright Chromium with extension. Run 'npx playwright install chromium' first. Original error: ${message}`
  );
}

try {
  const extensionServiceWorker =
    context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker", { timeout: 15_000 }));
  const extensionOrigin = getExtensionOriginFromServiceWorkerUrl(extensionServiceWorker.url());
  const managerUrl = buildManagerUrl(extensionOrigin);

  await openFixtureTabs(context);

  const managerPage = await context.newPage();
  await managerPage.goto(managerUrl, { waitUntil: "domcontentloaded" });
  await managerPage.waitForSelector("#status");
  await managerPage.waitForFunction(() => {
    const status = document.querySelector("#status");
    return status?.textContent?.includes("Ready.");
  });

  const trackedTabsText = await managerPage.locator("#tracked-tabs").textContent();

  if (trackedTabsText !== "3") {
    throw new Error(`Expected 3 tracked tabs, got: ${trackedTabsText}`);
  }

  await managerPage.locator("#threshold-input").fill("1");
  await managerPage.locator("#save-threshold").click();
  await managerPage.waitForFunction(() => document.body.textContent?.includes("Rule updated."));
  await managerPage.waitForFunction(() => document.body.textContent?.includes("example.com"));

  const exampleOrgCheckbox = managerPage.locator('[data-role="cluster-checkbox"][data-hostname="example.org"]');
  await exampleOrgCheckbox.check();
  managerPage.once("dialog", (dialog) => dialog.accept());
  await managerPage.locator("#close-selected").click();
  await managerPage.waitForFunction(() => document.body.textContent?.includes("Closed 1 selected tabs."));

  const trackedTabsAfterClose = await managerPage.locator("#tracked-tabs").textContent();

  if (trackedTabsAfterClose !== "2") {
    throw new Error(`Expected 2 tracked tabs after close, got: ${trackedTabsAfterClose}`);
  }

  console.log("Extension smoke passed.");
} finally {
  await context.close();
  await rm(userDataDir, { recursive: true, force: true });
}

async function openFixtureTabs(context) {
  const fixtureUrls = ["https://example.com", "https://example.com/?tab=2", "https://example.org"];

  for (const url of fixtureUrls) {
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded" });
  }
}
