import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

const layerRestriction = (patterns) => ({
  files: patterns.files,
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: patterns.forbidden.map((p) => ({
          group: [p],
          message: patterns.message,
        })),
      },
    ],
  },
});

export default tseslint.config(
  { ignores: ["dist", "src-tauri/target", "coverage", "reports", ".stryker-tmp"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    ignores: ["src/main.tsx"],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
    },
  },
  layerRestriction({
    files: ["src/domain/**/*.{ts,tsx}"],
    forbidden: ["@/app/*", "@/infra/*", "@/ui/*", "../app/*", "../infra/*", "../ui/*"],
    message: "domain は他の層を import できません",
  }),
  layerRestriction({
    files: ["src/app/**/*.{ts,tsx}"],
    forbidden: ["@/infra/*", "@/ui/*", "../infra/*", "../ui/*"],
    message: "app は domain のみ import できます",
  }),
  layerRestriction({
    files: ["src/infra/**/*.{ts,tsx}"],
    forbidden: ["@/ui/*", "../ui/*"],
    message: "infra は ui を import できません",
  }),
  layerRestriction({
    files: ["src/ui/**/*.{ts,tsx}"],
    forbidden: ["@/infra/*", "../infra/*"],
    message: "ui は infra を import できません（組み立ては main.tsx）",
  }),
);