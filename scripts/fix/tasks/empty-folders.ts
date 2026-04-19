import { COLORS } from '../../check/constants';
import type { Task } from '../../check/types';

export function buildEmptyFoldersFixTasks(): Task[] {
  return [
    {
      label: 'empty-folders',
      cmd: ['bun', 'run', 'scripts/check/empty-folders.ts', '--prune'],
      color: COLORS.cyan,
      group: 'empty-folders'
    }
  ];
}
