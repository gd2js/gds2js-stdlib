import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

function normalize(raw) {
  if (typeof raw !== "string" || raw.trim() === "") {
    throw new Error("A release version is required, for example: 0.2.0 or v0.2.0");
  }
  const value = raw.trim().replace(/^v/i, "");
  if (!SEMVER.test(value)) {
    throw new Error(`Invalid release version "${raw}". Expected X.Y.Z, optionally prefixed with "v".`);
  }
  return value;
}

function manifestPaths() {
  const paths = [path.join(root, "package.json")];
  const packagesDir = path.join(root, "packages");
  for (const entry of fs.readdirSync(packagesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = path.join(packagesDir, entry.name, "package.json");
    if (fs.existsSync(file)) paths.push(file);
  }
  return paths.sort();
}

function readManifest(file) {
  const text = fs.readFileSync(file, "utf8");
  const match = text.match(/"version"\s*:\s*"([^"]+)"/);
  if (!match) {
    throw new Error(`No "version" field found in ${path.relative(root, file)}`);
  }
  return { text, version: match[1] };
}

function writeManifest(file, text, version) {
  const next = text.replace(/("version"\s*:\s*")[^"]+(")/, `$1${version}$2`);
  if (next === text) {
    throw new Error(`Could not update "version" in ${path.relative(root, file)}`);
  }
  fs.writeFileSync(file, next, "utf8");
}

function verify(raw) {
  const expected = normalize(raw);
  const mismatches = [];
  const files = manifestPaths();
  for (const file of files) {
    const { version } = readManifest(file);
    if (version !== expected) {
      mismatches.push(`${path.relative(root, file)}: ${version}`);
    }
  }
  if (mismatches.length > 0) {
    throw new Error(
      `Release version ${expected} does not match these manifests:\n` +
        mismatches.map((line) => `  - ${line}`).join("\n") +
        `\nRun "pnpm release:version:set ${expected}" first.`,
    );
  }
  console.log(`Release version ${expected} matches ${files.length} manifests.`);
}

function set(raw) {
  const version = normalize(raw);
  const files = manifestPaths();
  for (const file of files) {
    const { text, version: current } = readManifest(file);
    if (current !== version) {
      writeManifest(file, text, version);
    }
    console.log(`${path.relative(root, file)} -> ${version}`);
  }
}

try {
  const [command, raw] = process.argv.slice(2);
  if (command === "normalize") {
    console.log(normalize(raw));
  } else if (command === "verify") {
    verify(raw ?? process.env.RELEASE_VERSION);
  } else if (command === "set") {
    set(raw);
  } else {
    throw new Error("Usage: node scripts/release-version.mjs <normalize|verify|set> <version>");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
