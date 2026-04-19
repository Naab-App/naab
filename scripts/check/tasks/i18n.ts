import { COLORS } from '../constants';
import type { Task } from '../types';

export function buildI18nTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'i18n-parity',
      cmd: ['bun', 'run', 'scripts/enforce-i18n.ts'],
      color: COLORS.yellow,
      group: 'i18n-parity'
    },
    {
      label: 'i18n-unused',
      cmd: ['bun', 'run', 'scripts/find-unused-i18n-keys.ts'],
      color: COLORS.yellow,
      group: 'i18n-unused'
    }
  ];
}
