import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const distDir = resolve(root, "dist");

const [{ findExtensionlessRelativeImports, findHighFrequencyBackgroundListeners, validateBuildArtifacts }, filePaths, manifestRaw, managerHtml] = await Promise.all([
  import(resolve(distDir, "src/lib/build-validation.js")),
  listFiles(distDir),
  readFile(resolve(distDir, "manifest.json"), "utf8"),
  readFile(resolve(distDir, "manager.html"), "utf8")
]);

const errors = validateBuildArtifacts({
  filePaths,
  manifest: JSON.parse(manifestRaw),
  managerHtml
});

for (const [relativePath, fileContent] of await listJavaScriptSources(distDir)) {
  const invalidSpecifiers = findExtensionlessRelativeImports(fileContent);

  for (const specifier of invalidSpecifiers) {
    errors.push(`Missing .js extension in ${relativePath}: ${specifier}`);
  }
}

const backgroundSource = await readFile(resolve(distDir, "src/background.js"), "utf8");

for (const listener of findHighFrequencyBackgroundListeners(backgroundSource)) {
  errors.push(`Disallowed high-frequency background listener: ${listener}`);
}

if (errors.length > 0) {
  console.error("Smoke check failed:");

  for (const error of errors) {
    console.error(`- ${error}`);
  }

  process.exit(1);
}

console.log(`Smoke check passed. Verified ${filePaths.size} dist assets.`);

async function listFiles(directory) {
  const results = new Set();

  async function walk(currentDirectory, prefix = "") {
    const entries = await readdir(currentDirectory, { withFileTypes: true });

    for (const entry of entries) {
      const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
      const absolutePath = resolve(currentDirectory, entry.name);

      if (entry.isDirectory()) {
        await walk(absolutePath, relativePath);
        continue;
      }

      results.add(relativePath);
    }
  }

  await walk(directory);
  return results;
}

async function listJavaScriptSources(directory) {
  const results = [];

  async function walk(currentDirectory, prefix = "") {
    const entries = await readdir(currentDirectory, { withFileTypes: true });

    for (const entry of entries) {
      const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
      const absolutePath = resolve(currentDirectory, entry.name);

      if (entry.isDirectory()) {
        await walk(absolutePath, relativePath);
        continue;
      }

      if (!relativePath.endsWith(".js")) {
        continue;
      }

      const content = await readFile(absolutePath, "utf8");
      results.push([relativePath, content]);
    }
  }

  await walk(directory);
  return results;
}
