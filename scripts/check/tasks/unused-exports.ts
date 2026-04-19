import { COLORS } from '../constants';
import type { Task } from '../types';

export function buildUnusedExportsTasks(): Task[] {
  return [
    {
      label: 'unused-exports',
      cmd: ['bun', 'run', 'scripts/check/unused-exports.ts'],
      color: COLORS.cyan,
      group: 'unused-exports'
    }
  ];
}
