import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagesDir = path.join(root, "packages");

function rewriteDeclarations(file) {
  const before = fs.readFileSync(file, "utf8");
  const after = before
    .replace(/(\bfrom\s*["'])(\.\.?\/[^"']+)\.ts(["'])/g, "$1$2.js$3")
    .replace(/(\bimport\s*\(\s*["'])(\.\.?\/[^"']+)\.ts(["']\s*\))/g, "$1$2.js$3")
    .replace(/(\bimport\s+["'])(\.\.?\/[^"']+)\.ts(["'])/g, "$1$2.js$3");
  if (after === before) return false;
  fs.writeFileSync(file, after, "utf8");
  return true;
}

function walk(directory, files = []) {
  if (!fs.existsSync(directory)) return files;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.isFile() && entry.name.endsWith(".d.ts")) files.push(full);
  }
  return files;
}

let changed = 0;
for (const entry of fs.readdirSync(packagesDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const dist = path.join(packagesDir, entry.name, "dist");
  for (const file of walk(dist)) {
    if (rewriteDeclarations(file)) changed += 1;
  }
}
console.log(`Rewrote ${changed} declaration file(s).`);
