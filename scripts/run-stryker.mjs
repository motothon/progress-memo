import { execSync, spawnSync } from "node:child_process";

function listMutateTargets() {
  let output = "";
  try {
    output = execSync("git diff --name-only origin/main...HEAD", { encoding: "utf8" });
  } catch {
    output = execSync("git diff --name-only HEAD~1 HEAD", { encoding: "utf8" });
  }

  return output
    .trim()
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((file) => file.startsWith("src/"))
    .filter((file) => !file.includes(".test."))
    .filter((file) => !file.includes(".spec."))
    .filter((file) => !file.startsWith("src-tauri/"))
    .filter((file) => !file.startsWith("src/infra/tauri/"));
}

const targets = listMutateTargets();

if (targets.length === 0) {
  console.log("No mutate targets under src/ (excluding tests and src-tauri).");
  process.exit(0);
}

console.log("Stryker mutate targets:", targets.join(", "));

const result = spawnSync(
  "npx",
  ["stryker", "run", "--mutate", targets.join(",")],
  { stdio: "inherit" },
);

process.exit(result.status ?? 1);