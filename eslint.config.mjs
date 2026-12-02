import { FlatCompat } from "@eslint/eslintrc";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const eslintConfig = [
  { ignores: [".next/**", "out/**", "build/**", "next-env.d.ts"] },
  { files: ["**/*.{js,jsx,mjs,cjs,ts,tsx}"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

export default eslintConfig;
