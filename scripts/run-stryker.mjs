import { execSync, spawnSync } from "node:child_process";

/** @param {string} file */
function isMutateTarget(file) {
  if (!file.startsWith("src/")) return false;
  if (!/\.(ts|tsx)$/.test(file)) return false;
  if (file.includes(".test.") || file.includes(".spec.")) return false;
  if (file.startsWith("src-tauri/")) return false;
  if (file.startsWith("src/infra/tauri/")) return false;

  const skipReasonOnly = new Set([
    "src/app/repository.ts",
    "src/domain/types.ts",
    "src/ui/screens.tsx",
    "src/vite-env.d.ts",
    "src/test/setup.ts",
  ]);
  return !skipReasonOnly.has(file);
}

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
    .filter(isMutateTarget);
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