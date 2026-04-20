import { describe, expect, it } from "vitest";

import { formatCloseTabsFeedback } from "../src/lib/manager-feedback";

describe("formatCloseTabsFeedback", () => {
  it("reports full success when all tabs close", () => {
    expect(
      formatCloseTabsFeedback({
        closedCount: 3,
        failedCount: 0
      })
    ).toBe("Closed 3 selected tabs.");
  });

  it("reports partial success when some tabs already disappeared", () => {
    expect(
      formatCloseTabsFeedback({
        closedCount: 2,
        failedCount: 1
      })
    ).toBe("Closed 2 tabs. 1 tab was already gone.");
  });

  it("reports pure failure when nothing closes", () => {
    expect(
      formatCloseTabsFeedback({
        closedCount: 0,
        failedCount: 2
      })
    ).toBe("No tabs closed. 2 tabs were already gone.");
  });
});
