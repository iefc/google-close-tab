import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import {
  buildStoreListing,
  buildStoreShortDescription
} from "../dist/src/lib/store-metadata.js";

const root = resolve(import.meta.dirname, "..");
const outputDir = resolve(root, "output", "store");

await mkdir(outputDir, { recursive: true });

await writeFile(resolve(outputDir, "short-description.txt"), `${buildStoreShortDescription()}\n`, "utf8");
await writeFile(resolve(outputDir, "listing.md"), buildStoreListing(), "utf8");

console.log(`Store metadata created in ${outputDir}`);
