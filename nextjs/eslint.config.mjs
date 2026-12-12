import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Migration fidelity decisions (see README "Intentional deviations from Next.js defaults"):
    files: ["app/**/*.tsx", "components/**/*.tsx"],
    rules: {
      // Original images are pre-sized WebP with explicit width/height + lazy loading; next/image would
      // rewrite the markup (wrapper styles, srcset) and change rendering, which the pixel-parity brief forbids.
      "@next/next/no-img-element": "off",
      // The site is a multi-page app: its runtimes initialise once per page load, exactly like the original.
      "@next/next/no-html-link-for-pages": "off",
    },
  },
  {
    // App Router root layouts render <head> directly (this rule targets the Pages Router).
    files: ["components/shell/RootShell.tsx"],
    rules: { "@next/next/no-head-element": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "visual-report/**", "test-results/**", "playwright-report/**"]),
]);

export default eslintConfig;
