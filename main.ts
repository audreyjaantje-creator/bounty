// Deterministic static build: copies app/ to out/ with no network access.
// Node 22+ runs this TypeScript file directly.
import { cpSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const appDir = join(root, "app");
const outDir = join(root, "out");
if (!existsSync(join(appDir, "index.html"))) throw new Error("app/index.html missing");
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(appDir, outDir, { recursive: true });
console.log("Built static deal finder into out/ (no network used).");
