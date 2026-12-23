import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import sveltePlugin from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';
import globals from 'globals';

/**
 * ESLint 9 flat config for keystone-dashboard-layout-svelte.
 *
 * The TypeScript rule set mirrors the React package's (naming conventions `I…`/`E…`/`T…`, explicit return types, the style
 * rules), minus the React-specific rules, plus `eslint-plugin-svelte`'s recommended set for `.svelte` files.
 */
export default [
  {
    ignores: ['dist/**', '**/coverage/**', 'node_modules/**', 'e2e-fixture/**', 'dist-e2e-fixture/**', 'reports/**', '.stryker-tmp/**', '**/.stryker-tmp/**', '.svelte-kit/**', '*.tgz'],
  },

  js.configs.recommended,
  ...tsPlugin.configs['flat/recommended'],
  ...sveltePlugin.configs['flat/recommended'],

  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },

  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { sourceType: 'module' },
    },
    plugins: { '@typescript-eslint': tsPlugin },
    rules: {
      '@typescript-eslint/array-type': ['error', { default: 'array' }],
      '@typescript-eslint/ban-ts-comment': ['warn'],
      '@typescript-eslint/default-param-last': ['error'],
      '@typescript-eslint/explicit-function-return-type': ['error', { allowHigherOrderFunctions: false }],
      '@typescript-eslint/naming-convention': [
        'error',
        { custom: { regex: '^I[A-Z]', match: true }, format: ['PascalCase'], selector: 'interface' },
        { custom: { regex: '^E[A-Z]', match: true }, format: ['PascalCase'], selector: 'enum' },
        { custom: { regex: '^T[A-Z]', match: true }, format: ['PascalCase'], selector: 'typeAlias' },
      ],
      '@typescript-eslint/no-empty-function': ['error'],
      '@typescript-eslint/no-shadow': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^_', argsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['error', 'groupCollapsed', 'groupEnd', 'info', 'trace', 'warn'] }],
      'no-else-return': 'warn',
      'no-nested-ternary': 'warn',
      'no-return-assign': ['error'],
      'prefer-const': ['error', { ignoreReadBeforeAssign: false }],
      semi: ['error', 'always'],
    },
  },

  {
    files: ['**/*.svelte'],
    languageOptions: {
      parser: svelteParser,
      parserOptions: { parser: tsParser, extraFileExtensions: ['.svelte'] },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^_', argsIgnorePattern: '^_' }],
      'prefer-const': 'off',
    },
  },

  // `.svelte.ts` files use runes; plain JS files and tests don't need explicit return types.
  {
    files: ['**/*.js', 'tests/**/*.ts', 'e2e/**/*.ts'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-empty-function': 'off',
    },
  },
];
