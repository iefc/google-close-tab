import { describe, expect, it } from "vitest";

import {
  buildReleaseNotes,
  getReleaseArchiveName
} from "../src/lib/release-artifacts";

describe("getReleaseArchiveName", () => {
  it("builds versioned zip name", () => {
    expect(getReleaseArchiveName("0.1.0")).toBe("close-tab-0.1.0.zip");
  });
});

describe("buildReleaseNotes", () => {
  it("includes version, archive, and install steps", () => {
    const notes = buildReleaseNotes({
      version: "0.1.0",
      archiveName: "close-tab-0.1.0.zip"
    });

    expect(notes).toContain("# close-tab v0.1.0");
    expect(notes).toContain("close-tab-0.1.0.zip");
    expect(notes).toContain("chrome://extensions/");
  });
});
