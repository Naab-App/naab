import type { EventColor } from '@/@types/common/big-calendar';
import type { InvoiceStatus, VisitStatus } from '@/api/visits/types';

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
  return Boolean(
    status && ATTENDANCE_TOGGLE_STATUSES.has(status as VisitStatus)
  );
}

export function isVisitLate(lateByMinutes?: number | null): boolean {
  return (lateByMinutes ?? 0) > 0;
}

export function computeVisitLateByMinutes(
  status: string | null | undefined,
  scheduledAt: Date | null,
  patientArrivedAt: Date | null,
  now: Date,
  endAt: Date | null
): number | null {
  if (status === 'cancelled' || status === 'completed') {
    return null;
  }

  if (patientArrivedAt && scheduledAt) {
    const diffMs = patientArrivedAt.getTime() - scheduledAt.getTime();

    return diffMs > 0 ? Math.floor(diffMs / 60000) : null;
  }

  if (
    !patientArrivedAt &&
    scheduledAt &&
    endAt &&
    now.getTime() > endAt.getTime()
  ) {
    return Math.floor((now.getTime() - endAt.getTime()) / 60000);
  }

  return null;
}

export function mapVisitStatusToColor(status: VisitStatus): EventColor {
  return STATUS_COLOR_MAP[status] ?? 'blue';
}

export function deriveCalendarEventLateAndColor(params: {
  status: string | undefined;
  effectiveScheduledAt: Date;
  effectiveEndAt: Date;
  patientArrivedAtIso: string | null | undefined;
  now: Date;
}): {
  lateByMinutes: number | null;
  isLate: boolean;
  color: EventColor;
} {
  const patientArrivedDate = params.patientArrivedAtIso
    ? new Date(params.patientArrivedAtIso)
    : null;
  const lateByMinutes = computeVisitLateByMinutes(
    params.status,
    params.effectiveScheduledAt,
    patientArrivedDate,
    params.now,
    params.effectiveEndAt
  );
  const status = (params.status ?? 'scheduled') as VisitStatus;
  const hasPatientArrived = Boolean(params.patientArrivedAtIso);

  return {
    lateByMinutes,
    isLate: !hasPatientArrived && isVisitLate(lateByMinutes),
    color: mapVisitCalendarColor(
      status,
      lateByMinutes,
      params.patientArrivedAtIso
    )
  };
}

export function mapVisitCalendarColor(
  status: VisitStatus,
  lateByMinutes: number | null | undefined,
  patientArrivedAt: string | null | undefined
): EventColor {
  if (status === 'cancelled') {
    return 'red';
  }
  if (status === 'completed') {
    return 'gray';
  }
  if (patientArrivedAt) {
    return 'green';
  }
  if (isVisitLate(lateByMinutes)) {
    return 'yellow';
  }

  return mapVisitStatusToColor(status);
}

export function isVisitInvoiceLocked(
  _invoiceStatus: InvoiceStatus | null | undefined
): boolean {
  return false;
}
