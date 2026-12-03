import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import { defineConfig } from 'eslint/config'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

/**
 * Shared flat config for the whole repo.
 *
 * Type-aware rules run on TypeScript 6 (the classic compiler API), which this package
 * pins. Everything else typechecks with TypeScript 7; pnpm resolves typescript-eslint's
 * `typescript` peer from this package, so the two never meet.
 *
 * @param {{ tsconfigRootDir: string }} options
 */
export function createConfig({ tsconfigRootDir }) {
  return defineConfig(
    {
      ignores: [
        '**/node_modules/**',
        '**/dist/**',
        '**/coverage/**',
        '**/.turbo/**',
        '**/.expo/**',
        '**/expo-env.d.ts',
        '**/test-results/**',
        '**/playwright-report/**',
        'packages/db/drizzle/**',
      ],
    },
    js.configs.recommended,
    tseslint.configs.recommendedTypeChecked,
    {
      languageOptions: {
        globals: { ...globals.node },
        parserOptions: { projectService: true, tsconfigRootDir },
      },
      rules: {
        '@typescript-eslint/consistent-type-imports': [
          'error',
          { fixStyle: 'separate-type-imports' },
        ],
        '@typescript-eslint/no-unused-vars': [
          'error',
          { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
        ],
        // Packages are consumed through their `exports`, never their internals.
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: ['@minda/*/src', '@minda/*/src/*'],
                message: 'Import a package through its exports, not its src/ files.',
              },
            ],
          },
        ],
        // Configuration is read once, validated, in an env module.
        'no-restricted-syntax': [
          'error',
          {
            selector: "MemberExpression[object.name='process'][property.name='env']",
            message: 'Read configuration through the validated env module, not process.env.',
          },
        ],
      },
    },
    {
      files: [
        '**/env.ts',
        '**/config.ts',
        '**/*.config.{js,mjs,ts}',
        '**/scripts/**',
        'tooling/**',
      ],
      rules: { 'no-restricted-syntax': 'off' },
    },
    {
      files: ['**/*.{js,mjs,cjs}'],
      extends: [tseslint.configs.disableTypeChecked],
    },
    {
      // Tool configs that must be CommonJS (Metro).
      files: ['**/metro.config.js', '**/*.cjs'],
      rules: { '@typescript-eslint/no-require-imports': 'off' },
    },
    {
      files: ['**/*.tsx'],
      plugins: { 'react-hooks': reactHooks },
      languageOptions: { globals: { ...globals.browser } },
      rules: {
        'react-hooks/rules-of-hooks': 'error',
        'react-hooks/exhaustive-deps': 'error',
      },
    },
    prettier,
  )
}
