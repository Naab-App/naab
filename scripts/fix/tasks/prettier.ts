import { resolve } from 'node:path';
import { COLORS } from '../../check/constants';
import type { Task } from '../../check/types';

const PRETTIER_BIN = resolve('node_modules/prettier/bin/prettier.cjs');

export function buildPrettierFixTasks(chunks: string[][]): Task[] {
  return chunks.map((chunk, index) => ({
    label: `prettier [${index + 1}/${chunks.length}]`,
    cmd: [
      'bun',
      PRETTIER_BIN,
      '--write',
      '--ignore-unknown',
      '--no-error-on-unmatched-pattern',
      ...chunk
    ],
    color: COLORS.yellow,
    group: 'prettier'
  }));
}
