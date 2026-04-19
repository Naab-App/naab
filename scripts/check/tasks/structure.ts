import { COLORS } from '../constants';
import type { Task } from '../types';

export function buildStructureTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'structure',
      cmd: ['bun', 'run', 'scripts/enforce-structure.ts'],
      color: COLORS.cyan,
      group: 'structure'
    }
  ];
}
