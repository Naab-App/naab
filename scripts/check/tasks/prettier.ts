import { resolve } from 'node:path';
import { COLORS } from '../constants';
import type { Task } from '../types';

const PRETTIER_BIN = resolve('node_modules/prettier/bin/prettier.cjs');

export function buildPrettierTasks(chunks: string[][]): Task[] {
  return chunks.map((chunk, index) => ({
    label: `prettier [${index + 1}/${chunks.length}]`,
    cmd: [
      'bun',
      PRETTIER_BIN,
      '--check',
      '--ignore-unknown',
      '--no-error-on-unmatched-pattern',
      ...chunk
    ],
    color: COLORS.yellow,
    group: 'prettier'
  }));
}
