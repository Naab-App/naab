import { COLORS } from '../constants';
import type { Task } from '../types';

export function buildTscTasks(): Task[] {
  return [
    {
      label: 'tsc',
      cmd: ['tsc', '--noEmit'],
      color: COLORS.green,
      group: 'tsc'
    }
  ];
}
