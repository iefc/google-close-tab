const DEFAULT_CHROME_PATHS = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser"
];

export function getExtensionOriginFromServiceWorkerUrl(serviceWorkerUrl: string): string {
  const parsed = new URL(serviceWorkerUrl);
  return `${parsed.protocol}//${parsed.host}`;
}

export function buildManagerUrl(extensionOrigin: string): string {
  return `${extensionOrigin}/manager.html`;
}

export function getSystemChromePath(environment: Record<string, string | undefined>): string {
  if (environment.CHROME_PATH) {
    return environment.CHROME_PATH;
  }

  return DEFAULT_CHROME_PATHS[0];
}
