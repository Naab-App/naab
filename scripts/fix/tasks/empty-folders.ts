import { COLORS } from '../../check/constants';
import type { Task } from '../../check/types';

export function buildEmptyFoldersFixTasks(): Task[] {
  return [
    {
      label: 'empty-folders',
      cmd: ['bun', 'run', 'scripts/fix/empty-folders.ts'],
      color: COLORS.cyan,
      group: 'empty-folders'
    }
  ];
}
