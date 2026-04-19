import { COLORS } from '../../check/constants';
import type { Task } from '../../check/types';

export function buildI18nFixTasks(): Task[] {
  return [
    {
      label: 'i18n-unused',
      cmd: ['bun', 'run', 'scripts/find-unused-i18n-keys.ts', '--write'],
      color: COLORS.yellow,
      group: 'i18n-unused'
    }
  ];
}
