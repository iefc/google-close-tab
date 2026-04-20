import { cp, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const publicDir = resolve(root, "public");
const distDir = resolve(root, "dist");

await mkdir(distDir, { recursive: true });
await cp(publicDir, distDir, { recursive: true });
