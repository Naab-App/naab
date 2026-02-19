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
  endOfLine: 'lf',
  plugins: [
    '@trivago/prettier-plugin-sort-imports',
    './dev-artifacts/prettier/prettier-plugin-jsx-no-blank-lines.js'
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
