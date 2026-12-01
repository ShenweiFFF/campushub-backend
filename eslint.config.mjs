import security from "eslint-plugin-security";
import tseslint from "typescript-eslint";

export default [
  {
    files: ["src/**/*.ts"],
    ignores: ["src/**/__tests__/**", "src/test/**"],
    languageOptions: {
      parser: tseslint.parser,
    },
    plugins: { security },
    rules: security.configs.recommended.rules,
  },
];
