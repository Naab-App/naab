import type { EventColor } from '@/@types/common/big-calendar';
import type { VisitStatus } from '@/lib/convex/data/visits';

const STATUS_COLOR_MAP: Partial<Record<VisitStatus, EventColor>> = {
  draft: 'gray',
  scheduled: 'blue',
  confirmed: 'green',
  in_progress: 'purple',
  completed: 'gray',
  cancelled: 'red',
  no_show: 'orange',
  late: 'yellow'
};

const ATTENDANCE_TOGGLE_STATUSES = new Set<VisitStatus>([
  'draft',
  'scheduled',
  'confirmed',
  'in_progress',
  'late',
  'no_show'
]);

export function isVisitPatientAttendanceToggleable(
  status: string | null | undefined
): boolean {
  return !!(status && ATTENDANCE_TOGGLE_STATUSES.has(status as VisitStatus));
}

export function isVisitLate(lateByMinutes?: number | null): boolean {
  return (lateByMinutes ?? 0) > 0;
}

export function computeVisitLateByMinutes(
  status: string | null | undefined,
  scheduledAt: Date | null,
  patientArrived: boolean,
  now: Date,
  endAt: Date | null
): number | null {
  if (status === 'cancelled' || status === 'completed') {
    return null;
  }

  if (
    patientArrived ||
    !scheduledAt ||
    now.getTime() <= scheduledAt.getTime() ||
    (endAt !== null && now.getTime() > endAt.getTime())
  ) {
    return null;
  }

  return Math.floor((now.getTime() - scheduledAt.getTime()) / 60000);
}

function mapVisitStatusToColor(status: VisitStatus): EventColor {
  return STATUS_COLOR_MAP[status] ?? 'blue';
}

export function deriveCalendarEventLateAndColor(params: {
  status: string | undefined;
  effectiveScheduledAt: Date;
  effectiveEndAt: Date;
  patientArrived: boolean;
  now: Date;
}): {
  lateByMinutes: number | null;
  isLate: boolean;
  color: EventColor;
} {
  const lateByMinutes = computeVisitLateByMinutes(
    params.status,
    params.effectiveScheduledAt,
    params.patientArrived,
    params.now,
    params.effectiveEndAt
  );
  const status = (params.status ?? 'scheduled') as VisitStatus;

  return {
    lateByMinutes,
    isLate: !params.patientArrived && isVisitLate(lateByMinutes),
    color: mapVisitCalendarColor(status, lateByMinutes, params.patientArrived)
  };
}

export function mapVisitCalendarColor(
  status: VisitStatus,
  lateByMinutes: number | null | undefined,
  patientArrived: boolean
): EventColor {
  if (status === 'cancelled') {
    return 'red';
  }
  if (status === 'completed') {
    return 'gray';
  }
  if (patientArrived) {
    return 'green';
  }
  if (isVisitLate(lateByMinutes)) {
    return 'yellow';
  }

  return mapVisitStatusToColor(status);
}
