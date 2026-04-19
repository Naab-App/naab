import { COLORS } from '../constants';
import type { Task } from '../types';

export function buildUnusedAssetsTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'unused-assets',
      cmd: ['bun', 'run', 'scripts/check/unused-assets.ts'],
      color: COLORS.cyan,
      group: 'unused-assets'
    }
  ];
}
