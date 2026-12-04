import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // All HTTP goes through src/lib/api/client.ts. Components must not call fetch directly.
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message: "Use the typed API client in src/lib/api instead of calling fetch directly.",
        },
      ],
    },
  },
  {
    // The API client is the one place allowed to use fetch. Tests may stub it.
    files: ["src/lib/api/client.ts", "tests/**/*.{ts,tsx}"],
    rules: { "no-restricted-globals": "off" },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "assets-source/**",
    "coverage/**",
  ]),
]);

export default eslintConfig;
