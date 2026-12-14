// Copy the built studio (apps/studio/dist) and the licence files into the desktop app.
import { cpSync, existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const dist = resolve(root, "apps/studio/dist");
const app = resolve(import.meta.dirname, "../app");
if (!existsSync(resolve(dist, "index.html"))) {
  console.error("apps/studio/dist is missing — run `npm run studio` (pnpm build:studio) first.");
  process.exit(1);
}
rmSync(app, { recursive: true, force: true });
cpSync(dist, app, { recursive: true });
for (const f of ["LICENSE", "THIRD_PARTY_NOTICES.md"]) {
  cpSync(resolve(root, f), resolve(import.meta.dirname, "..", f));
}
console.log(`copied ${dist} -> ${app}`);
