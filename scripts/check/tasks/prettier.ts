import { resolve } from 'node:path';
import { COLORS } from '../constants';
import type { Task } from '../types';

const PRETTIER_BIN = resolve('node_modules/prettier/bin/prettier.cjs');

export function buildPrettierTasks(
  chunks: string[][],
  isCheck: boolean
): Task[] {
  return chunks.map((chunk, index) => ({
    label: `prettier [${index + 1}/${chunks.length}]`,
    cmd: [
      'bun',
      PRETTIER_BIN,
      isCheck ? '--check' : '--write',
      '--ignore-unknown',
      '--no-error-on-unmatched-pattern',
      ...chunk
    ],
    color: COLORS.yellow,
    group: 'prettier'
  }));
}
