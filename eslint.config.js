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
  {
    ignores: [
      "dist",
      "src-tauri/target",
      "coverage",
      "reports",
      ".stryker-tmp",
      "scripts/eslint-layer-fixtures/**",
      "test-results/**",
      "playwright-report/**",
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["e2e/**/*.ts", "playwright.config.ts"],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.node,
    },
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    ignores: ["e2e/**", "playwright.config.ts"],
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
  {
    files: ["src/main.tsx"],
    rules: {
      "react-refresh/only-export-components": "off",
      "no-restricted-imports": "off",
    },
  },
  layerRestriction({
    files: [
      "src/domain/**/*.{ts,tsx}",
      "scripts/eslint-layer-fixtures/**/*.{ts,tsx}",
    ],
    forbidden: [
      "@/app",
      "@/app/**",
      "@/infra",
      "@/infra/**",
      "@/ui",
      "@/ui/**",
      "**/app/**",
      "**/infra/**",
      "**/ui/**",
      "**/src/app/**",
      "**/src/infra/**",
      "**/src/ui/**",
    ],
    message: "domain は他の層を import できません",
  }),
  layerRestriction({
    files: ["src/app/**/*.{ts,tsx}"],
    forbidden: [
      "@/infra",
      "@/infra/**",
      "@/ui",
      "@/ui/**",
      "**/infra/**",
      "**/ui/**",
      "**/src/infra/**",
      "**/src/ui/**",
    ],
    message: "app は domain のみ import できます",
  }),
  layerRestriction({
    files: ["src/infra/**/*.{ts,tsx}"],
    forbidden: ["@/ui", "@/ui/**", "**/ui/**", "**/src/ui/**"],
    message: "infra は ui を import できません",
  }),
  layerRestriction({
    files: ["src/ui/**/*.{ts,tsx}"],
    forbidden: ["@/infra", "@/infra/**", "**/infra/**", "**/src/infra/**"],
    message: "ui は infra を import できません（組み立ては main.tsx と ProgressMemoApp）",
  }),
);