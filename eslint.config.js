// @ts-check
import js from '@eslint/js';
import eslintPluginQuery from '@tanstack/eslint-plugin-query';
import eslintConfigPrettier from 'eslint-config-prettier';
import eslintPluginImport from 'eslint-plugin-import';
import eslintPluginReact from 'eslint-plugin-react';
import eslintPluginReactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist/',
      'node_modules/',
      'package-lock.json',
      '.env',
      '.env.*',
      'src/routes/routeTree.gen.ts',
      '.opencode/'
    ]
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    plugins: {
      react: eslintPluginReact,
      'react-hooks': eslintPluginReactHooks
    },
    languageOptions: {
      globals: { ...globals.browser }
    },
    settings: {
      react: { version: 'detect' }
    },
    rules: {
      ...eslintPluginReact.configs.recommended.rules,
      ...eslintPluginReactHooks.configs.recommended.rules,
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/incompatible-library': 'off'
    }
  },

  {
    plugins: {
      '@tanstack/query': eslintPluginQuery
    },
    rules: {
      ...eslintPluginQuery.configs.recommended.rules
    }
  },

  {
    plugins: {
      import: eslintPluginImport
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_' }
      ],
      'no-unused-vars': 'off',
      'no-unreachable': 'warn',
      'no-useless-constructor': 'warn',
      'no-useless-return': 'warn',
      'no-unneeded-ternary': 'warn',
      'no-empty': 'warn',
      'no-duplicate-imports': 'off',
      'import/no-duplicates': 'warn',
      'react/self-closing-comp': 'warn',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      '@typescript-eslint/no-empty-object-type': 'off'
    }
  },

  eslintConfigPrettier
);
