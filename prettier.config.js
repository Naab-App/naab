// @ts-check

/** @type {import('prettier').Config} */
const config = {
  tabWidth: 2,
  printWidth: 80,
  semi: true,
  singleQuote: true,
  jsxSingleQuote: false,
  trailingComma: 'none',
  bracketSpacing: true,
  bracketSameLine: false,
  arrowParens: 'always',
  endOfLine: 'auto',
  plugins: [
    '@trivago/prettier-plugin-sort-imports',
    './scripts/tooling/prettier-custom-rules/index.js'
  ],
  importOrder: [
    '^react$',
    '^react-dom$',
    '<THIRD_PARTY_MODULES>',
    '^(?:@/(?:assets|components|constants|hooks|pages|routes|stores|utils)(?:/.*|$)|\\.\\.?/.*)$'
  ],
  importOrderSortSpecifiers: true,
  importOrderSeparation: false
};

export default config;
