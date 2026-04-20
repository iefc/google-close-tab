import { describe, expect, it } from "vitest";

import {
  buildStoreListing,
  buildStoreShortDescription
} from "../src/lib/store-metadata";

describe("buildStoreShortDescription", () => {
  it("keeps store short description under Chrome Web Store limit", () => {
    const summary = buildStoreShortDescription();

    expect(summary.length).toBeLessThanOrEqual(132);
    expect(summary).toContain("tabs");
  });
});

describe("buildStoreListing", () => {
  it("includes value proposition and permissions rationale", () => {
    const listing = buildStoreListing();

    expect(listing).toContain("close-tab");
    expect(listing).toContain("tabs");
    expect(listing).toContain("Permissions");
    expect(listing).toContain("storage");
  });
});
