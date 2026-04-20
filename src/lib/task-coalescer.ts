export interface TaskCoalescer {
  flush: () => Promise<void>;
  schedule: () => void;
}

export function createTaskCoalescer(task: () => Promise<void> | void, delayMs: number): TaskCoalescer {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inFlight: Promise<void> | null = null;

  async function runTask(): Promise<void> {
    if (inFlight) {
      await inFlight;
      return;
    }

    inFlight = Promise.resolve(task()).finally(() => {
      inFlight = null;
    });
    await inFlight;
  }

  return {
    schedule() {
      if (timer) {
        return;
      }

      timer = setTimeout(() => {
        timer = null;
        void runTask();
      }, delayMs);
    },
    async flush() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }

      await runTask();
    }
  };
}
