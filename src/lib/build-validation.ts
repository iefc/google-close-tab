export interface BuildValidationInput {
  filePaths: Set<string>;
  manifest: {
    background?: {
      service_worker?: string;
    };
    action?: {
      default_icon?: Record<string, string>;
    };
    icons?: Record<string, string>;
  };
  managerHtml: string;
}

const HIGH_FREQUENCY_BACKGROUND_LISTENERS = [
  "chrome.tabs.onActivated.addListener",
  "chrome.tabs.onAttached.addListener",
  "chrome.tabs.onCreated.addListener",
  "chrome.tabs.onDetached.addListener",
  "chrome.tabs.onMoved.addListener",
  "chrome.tabs.onRemoved.addListener",
  "chrome.tabs.onReplaced.addListener",
  "chrome.tabs.onUpdated.addListener",
  "chrome.windows.onCreated.addListener",
  "chrome.windows.onFocusChanged.addListener",
  "chrome.windows.onRemoved.addListener",
  "chrome.tabGroups.onCreated.addListener",
  "chrome.tabGroups.onMoved.addListener",
  "chrome.tabGroups.onRemoved.addListener",
  "chrome.tabGroups.onUpdated.addListener",
  "chrome.idle.onStateChanged.addListener"
] as const;

export function validateBuildArtifacts(input: BuildValidationInput): string[] {
  const errors: string[] = [];
  const requiredPaths = new Set<string>();

  const serviceWorkerPath = input.manifest.background?.service_worker;

  if (serviceWorkerPath) {
    requiredPaths.add(stripRelativePrefix(serviceWorkerPath));
  }

  for (const iconPath of Object.values(input.manifest.icons ?? {})) {
    requiredPaths.add(stripRelativePrefix(iconPath));
  }

  for (const iconPath of Object.values(input.manifest.action?.default_icon ?? {})) {
    requiredPaths.add(stripRelativePrefix(iconPath));
  }

  const managerAssets = extractManagerAssetPaths(input.managerHtml);

  for (const assetPath of managerAssets) {
    requiredPaths.add(assetPath);
  }

  const iconPaths = new Set<string>([
    ...Object.values(input.manifest.icons ?? {}).map(stripRelativePrefix),
    ...Object.values(input.manifest.action?.default_icon ?? {}).map(stripRelativePrefix)
  ]);

  for (const requiredPath of requiredPaths) {
    if (input.filePaths.has(requiredPath)) {
      continue;
    }

    errors.push(`${iconPaths.has(requiredPath) ? "Missing icon asset" : "Missing manager asset"}: ${requiredPath}`);
  }

  return errors;
}

export function findExtensionlessRelativeImports(sourceText: string): string[] {
  const invalidSpecifiers = new Set<string>();

  for (const match of sourceText.matchAll(/(?:import|export)\s+(?:[^"'`]*?\s+from\s+)?["']([^"']+)["']/g)) {
    const specifier = match[1];

    if (!specifier.startsWith("./") && !specifier.startsWith("../")) {
      continue;
    }

    if (/\.[a-z0-9]+$/i.test(specifier)) {
      continue;
    }

    invalidSpecifiers.add(specifier);
  }

  return [...invalidSpecifiers];
}

export function findHighFrequencyBackgroundListeners(sourceText: string): string[] {
  return HIGH_FREQUENCY_BACKGROUND_LISTENERS.filter((listener) => sourceText.includes(listener));
}

export function extractManagerAssetPaths(html: string): string[] {
  const assetPaths = new Set<string>();

  for (const match of html.matchAll(/<(?:script|link)\b[^>]+(?:src|href)=["']([^"']+)["']/gi)) {
    const assetPath = match[1];

    if (!assetPath || assetPath.startsWith("http://") || assetPath.startsWith("https://")) {
      continue;
    }

    assetPaths.add(stripRelativePrefix(assetPath));
  }

  return [...assetPaths].sort();
}

function stripRelativePrefix(path: string): string {
  return path.replace(/^\.\//, "");
}
