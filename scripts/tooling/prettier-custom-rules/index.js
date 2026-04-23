// @ts-check
/**
 * Local Prettier plugins for this repo (see `prettier.config.js`).
 *
 * Keep the blank-lines plugin last in the `plugins` array so it runs after
 * @trivago/prettier-plugin-sort-imports; this module chains those preprocess
 * steps in `prettier-plugin-jsx-no-blank-lines.js`.
 */
export { default } from './prettier-plugin-jsx-no-blank-lines.js';
