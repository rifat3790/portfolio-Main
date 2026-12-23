import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // The wallet and report code reads loosely typed MongoDB documents throughout.
    files: ['src/app/api/admin/wallet/**', 'src/app/api/cron/**', 'src/lib/{emailService,issueNotifier,walletAutoMonth,whatsappService}.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "mobile-wallet/**",
  ]),
]);

export default eslintConfig;
