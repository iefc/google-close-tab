import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { spawn } from "node:child_process";

import { buildReleaseNotes, getReleaseArchiveName } from "../dist/src/lib/release-artifacts.js";

const root = resolve(import.meta.dirname, "..");
const distDir = resolve(root, "dist");
const outputDir = resolve(root, "output", "releases");
const manifest = JSON.parse(await readFile(resolve(distDir, "manifest.json"), "utf8"));
const version = manifest.version;
const archiveName = getReleaseArchiveName(version);
const archivePath = resolve(outputDir, archiveName);
const releaseNotesPath = resolve(outputDir, `close-tab-${version}-README.md`);

await mkdir(outputDir, { recursive: true });
await rm(archivePath, { force: true });

await runCommand("/usr/bin/ditto", ["-c", "-k", "--sequesterRsrc", "--keepParent", distDir, archivePath], root);

await writeFile(
  releaseNotesPath,
  buildReleaseNotes({
    version,
    archiveName
  }),
  "utf8"
);

console.log(`Release package created: ${archivePath}`);
console.log(`Release notes created: ${releaseNotesPath}`);

function runCommand(command, args, cwd) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, {
      cwd,
      stdio: "inherit"
    });

    child.on("error", rejectPromise);
    child.on("exit", (code) => {
      if (code === 0) {
        resolvePromise(undefined);
        return;
      }

      rejectPromise(new Error(`${command} exited with code ${code}`));
    });
  });
}
