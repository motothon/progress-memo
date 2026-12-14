import { spawnSync } from "node:child_process";

const fixtures = [
  "scripts/eslint-layer-fixtures/domain-imports-infra.ts",
  "scripts/eslint-layer-fixtures/domain-imports-infra-relative.ts",
  "scripts/eslint-layer-fixtures/domain-imports-parent-infra.ts",
];

for (const fixture of fixtures) {
  const result = spawnSync("npx", ["eslint", "--no-ignore", fixture], { encoding: "utf8" });
  if (result.status === 0) {
    console.error(`Expected eslint to fail on ${fixture}`);
    process.exit(1);
  }
  if (!/no-restricted-imports|import できません/.test(`${result.stdout}${result.stderr}`)) {
    console.error("eslint failed but not for layer restriction:", result.stdout, result.stderr);
    process.exit(1);
  }
}

console.log("ESLint layer guard OK (fixtures rejected)");