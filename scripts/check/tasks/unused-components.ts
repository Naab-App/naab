import { COLORS } from '../constants';
import type { Task } from '../types';

export function buildUnusedComponentsTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'unused-components',
      cmd: ['bun', 'run', 'scripts/check/unused-components.ts'],
      color: COLORS.cyan,
      group: 'unused-components'
    }
  ];
}
