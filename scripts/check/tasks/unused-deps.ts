import { COLORS } from '../constants';
import type { Task } from '../types';

export function buildUnusedDepsTasks(): Task[] {
  return [
    {
      label: 'unused-deps',
      cmd: ['bun', 'run', 'scripts/check/unused-deps.ts'],
      color: COLORS.cyan,
      group: 'unused-deps'
    }
  ];
}
