import type { EventColor } from '@/@types/common/big-calendar';
import type { VisitStatus } from '@/api/visits/types';

const STATUS_COLOR_MAP: Record<string, EventColor> = {
  draft: 'gray',
  scheduled: 'blue',
  confirmed: 'green',
  in_progress: 'purple',
  completed: 'gray',
  cancelled: 'red',
  no_show: 'orange'
};

export function mapVisitStatusToColor(status: VisitStatus): EventColor {
  return STATUS_COLOR_MAP[status] ?? 'blue';
}

export function isVisitLate(
  status: string,
  scheduledAt: string | null | undefined
): boolean {
  if (status !== 'scheduled' || !scheduledAt) return false;
  return new Date(scheduledAt) < new Date();
}
