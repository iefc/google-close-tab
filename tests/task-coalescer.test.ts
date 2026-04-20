import { afterEach, describe, expect, it, vi } from "vitest";

import { createTaskCoalescer } from "../src/lib/task-coalescer";

describe("createTaskCoalescer", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("coalesces repeated schedule calls into one task run", async () => {
    vi.useFakeTimers();
    let runs = 0;
    const coalescer = createTaskCoalescer(async () => {
      runs += 1;
    }, 100);

    coalescer.schedule();
    coalescer.schedule();
    coalescer.schedule();

    await vi.advanceTimersByTimeAsync(99);
    expect(runs).toBe(0);

    await vi.advanceTimersByTimeAsync(1);
    expect(runs).toBe(1);
  });

  it("flushes immediately when requested", async () => {
    vi.useFakeTimers();
    let runs = 0;
    const coalescer = createTaskCoalescer(async () => {
      runs += 1;
    }, 100);

    coalescer.schedule();
    await coalescer.flush();

    expect(runs).toBe(1);
  });
});
