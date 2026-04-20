export interface CloseTabsFeedbackInput {
  closedCount: number;
  failedCount: number;
}

export function formatCloseTabsFeedback(input: CloseTabsFeedbackInput): string {
  if (input.failedCount === 0) {
    return `Closed ${input.closedCount} selected tabs.`;
  }

  if (input.closedCount === 0) {
    return `No tabs closed. ${input.failedCount} ${pluralize("tab", input.failedCount)} ${wasWere(input.failedCount)} already gone.`;
  }

  return `Closed ${input.closedCount} ${pluralize("tab", input.closedCount)}. ${input.failedCount} ${pluralize("tab", input.failedCount)} ${wasWere(input.failedCount)} already gone.`;
}

function pluralize(word: string, count: number): string {
  return count === 1 ? word : `${word}s`;
}

function wasWere(count: number): string {
  return count === 1 ? "was" : "were";
}
