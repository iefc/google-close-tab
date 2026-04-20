export function isTrackableUrl(url: string): boolean {
  if (!url) {
    return false;
  }

  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getHostname(url: string): string | null {
  if (!isTrackableUrl(url)) {
    return null;
  }

  return new URL(url).hostname;
}
