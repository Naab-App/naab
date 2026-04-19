import { COLORS } from '../constants';
import type { Task } from '../types';

export function buildEmptyFoldersTasks(): Task[] {
  return [
    {
      label: 'empty-folders',
      cmd: ['bun', 'run', 'scripts/check/empty-folders.ts'],
      color: COLORS.cyan,
      group: 'empty-folders'
    }
  ];
}
