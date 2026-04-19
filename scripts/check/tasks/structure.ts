import { COLORS } from '../constants';
import type { Task } from '../types';

export function buildStructureTasks(): Task[] {
  return [
    {
      label: 'structure',
      cmd: ['bun', 'run', 'scripts/enforce-structure.ts'],
      color: COLORS.cyan,
      group: 'structure'
    }
  ];
}
