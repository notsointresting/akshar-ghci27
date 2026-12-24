// Bundles sw/sw.ts into public/sw.js. Runs before `next build`.
import { build } from "esbuild";
import { execSync } from "node:child_process";

let rev = String(Date.now());
try {
  rev = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim() + "-" + rev;
} catch {}

await build({
  entryPoints: ["sw/sw.ts"],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  outfile: "public/sw.js",
  define: { __REV__: JSON.stringify(rev) },
  logLevel: "warning",
});
console.log("sw built, revision", rev);
