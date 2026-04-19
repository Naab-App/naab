import { resolve } from 'node:path';
import { execPath } from 'node:process';
import { COLORS } from '../constants';
import type { Task } from '../types';

const ESLINT_BIN = resolve('node_modules/eslint/bin/eslint.js');

export function buildEslintTasks(
  chunks: string[][],
  isCheck: boolean
): Task[] {
  return chunks.map((chunk, index) => ({
    label: `eslint [${index + 1}/${chunks.length}]`,
    cmd: [
      execPath,
      ESLINT_BIN,
      '--cache',
      '--cache-strategy',
      'content',
      '--cache-location',
      `node_modules/.cache/eslint/.eslintcache.${index}`,
      '--no-warn-ignored',
      ...(isCheck ? [] : ['--fix']),
      ...chunk
    ],
    color: COLORS.cyan,
    group: 'eslint'
  }));
}
