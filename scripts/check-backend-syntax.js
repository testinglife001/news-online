const { readdirSync, statSync } = require("fs");
const { join } = require("path");
const { spawnSync } = require("child_process");

const root = join(__dirname, "..", "server");
const ignored = new Set(["node_modules", "uploads"]);

const listJsFiles = (dir) => {
  const files = [];
  for (const entry of readdirSync(dir)) {
    if (ignored.has(entry)) continue;
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) files.push(...listJsFiles(fullPath));
    if (stat.isFile() && entry.endsWith(".js")) files.push(fullPath);
  }
  return files;
};

const failures = [];
for (const file of listJsFiles(root)) {
  const result = spawnSync(process.execPath, ["--check", file], {
    stdio: "pipe",
    encoding: "utf8",
  });
  if (result.status !== 0) {
    failures.push({ file, output: result.stderr || result.stdout });
  }
}

if (failures.length) {
  for (const failure of failures) {
    console.error(`Syntax check failed: ${failure.file}`);
    console.error(failure.output);
  }
  process.exit(1);
}

console.log(`Backend syntax check passed (${listJsFiles(root).length} files).`);
