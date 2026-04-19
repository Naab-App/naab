import { COLORS } from '../constants';
import type { Task } from '../types';

export function buildTscTasks(isCheck: boolean): Task[] {
  if (!isCheck) {
    return [];
  }

  return [
    {
      label: 'tsc',
      cmd: ['tsc', '--noEmit'],
      color: COLORS.green,
      group: 'tsc'
    }
  ];
}
