// @ts-check
import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import eslintPluginImport from 'eslint-plugin-import';
import eslintPluginReact from 'eslint-plugin-react';
import eslintPluginReactHooks from 'eslint-plugin-react-hooks';
import eslintPluginUnusedImports from 'eslint-plugin-unused-imports';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import customRules from './scripts/tooling/eslint-custom-rules/index.js';

export default tseslint.config(
  {
    ignores: [
      'dist/',
      'node_modules/',
      'bun.lock',
      'package-lock.json',
      'pnpm-lock.yaml',
      'yarn.lock',
      '.env',
      '.env.*',
      '.opencode/',
      'src/routeTree.gen.ts',
      'src/routes/routeTree.gen.ts',
      'src/@types/generated/**',
      '.github/skills/**',
      'scripts/tooling/eslint-custom-rules/**'
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node
      }
    },
    plugins: {
      react: eslintPluginReact,
      'react-hooks': eslintPluginReactHooks,
      import: eslintPluginImport,
      'unused-imports': eslintPluginUnusedImports,
      local: customRules
    },
    settings: {
      // Explicit version avoids eslint-plugin-react calling `context.getFilename()`
      // (broken under ESLint 10 flat config when using `detect`).
      react: {
        version: '19.2'
      }
    },
    rules: {
      ...eslintPluginReact.configs.recommended.rules,
      ...eslintPluginReactHooks.configs.recommended.rules,

      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      'react/no-danger': 'warn',
      'react/self-closing-comp': 'warn',
      'react-hooks/exhaustive-deps': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/incompatible-library': 'off',
      'react-hooks/globals': 'off',
      'react-hooks/static-components': 'off',

      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          prefer: 'type-imports',
          fixStyle: 'separate-type-imports',
          disallowTypeAnnotations: false
        }
      ],
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-definitions': ['warn', 'interface'],
      '@typescript-eslint/naming-convention': [
        'warn',
        { selector: 'typeLike', format: ['PascalCase'] }
      ],

      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': [
        'off',
        {
          vars: 'all',
          varsIgnorePattern: '^_',
          args: 'after-used',
          argsIgnorePattern: '^_'
        }
      ],

      'no-unused-vars': 'off',
      'no-unreachable': 'warn',
      'no-useless-constructor': 'warn',
      'no-useless-return': 'warn',
      'no-unneeded-ternary': 'warn',
      'no-empty': 'warn',
      'use-isnan': 'warn',

      'padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: 'return' }
      ],

      'no-duplicate-imports': 'off',
      'import/no-duplicates': 'warn',
      // Broken on ESLint 10: rule reads `'sourceType' in context.parserOptions` but
      // parserOptions can be undefined in flat config (throws while loading the rule).
      'import/no-default-export': 'off',
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@number-flow/react',
              message:
                'Use @/components/ui/number-flow so number animations stay consistent.'
            }
          ]
        }
      ],

      'no-console': ['warn', { allow: ['warn', 'error'] }],

      'local/no-placeholder-comments': 'off',
      'local/no-destructured-hook-return': 'off',
      'local/hook-variable-naming': 'error',
      'local/no-hardcoded-permissions': 'error'
    }
  },
  eslintConfigPrettier,
  {
    files: ['**/*.{jsx,tsx}'],
    rules: {
      'react/jsx-newline': ['warn', { prevent: true, allowMultilines: false }],
      'react/jsx-no-literals': [
        'off',
        {
          noStrings: true,
          ignoreProps: true,
          allowedStrings: [
            '|',
            '-',
            '/',
            '.',
            ',',
            ':',
            ' ',
            'Esc',
            '+',
            'Loading',
            '...',
            '%',
            '₪',
            'Close',
            'Dialog',
            'More',
            'Ctrl',
            'K',
            '#',
            '•',
            '(',
            ')',
            '*',
            'Upload File Illustration',
            'Invoice No.',
            'Issue Date',
            'Customer',
            'Treatment Information',
            'Status',
            'Treatment',
            'Price',
            'Subtotal',
            'Tax',
            'Paid',
            'Remaining',
            'Total'
          ]
        }
      ],
      'local/no-destructured-props': 'off',
      'local/no-ltr-tailwind': 'error'
    }
  },
  {
    files: [
      'src/routes/**/*',
      '*.config.*',
      'vite.config.*',
      'scripts/tooling/prettier-custom-rules/**',
      'eslint.config.js'
    ],
    rules: {
      'import/no-default-export': 'off'
    }
  },
  {
    files: ['src/components/ui/number-flow.tsx'],
    rules: {
      'no-restricted-imports': 'off'
    }
  },
  {
    files: ['src/**/*.d.ts'],
    rules: {
      'import/no-default-export': 'off',
      '@typescript-eslint/consistent-type-definitions': 'off'
    }
  }
);
