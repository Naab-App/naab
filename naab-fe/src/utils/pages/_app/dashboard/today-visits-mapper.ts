import type { CalendarEvent } from '@/@types/common/big-calendar';
import type { DashboardTodayVisit } from '@/lib/convex/data/dashboard';
import type { InvoiceStatus } from '@/lib/convex/data/invoices';
import type { VisitResponse, VisitStatus } from '@/lib/convex/data/visits';
import { addMinutes, parseISO } from 'date-fns';
import { FALLBACK_VISIT_END_DURATION_MINUTES } from '@/constants/pages/_app/visits';
import {
  computeVisitLateByMinutes,
  isVisitLate,
  mapVisitCalendarColor
} from '@/utils/common/visit-status';

function msToIso(ms: number | null | undefined): string | null {
  return ms == null || Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

function resolveVisitTimes(row: DashboardTodayVisit) {
  const scheduledAt = msToIso(row.scheduledAt);
  const endTime = msToIso(row.endTime);
  const startTime = scheduledAt
    ? parseISO(scheduledAt)
    : new Date(row.scheduledAt);
  const end = endTime
    ? parseISO(endTime)
    : addMinutes(startTime, FALLBACK_VISIT_END_DURATION_MINUTES);

  return { scheduledAt, endTime, startTime, end };
}

function buildVisitResponse(
  row: DashboardTodayVisit,
  nowMs: number,
  times: ReturnType<typeof resolveVisitTimes>
): VisitResponse {
  const patientArrived = row.patientArrived ?? row.patientArrivedAt !== null;
  const endDate = times.endTime ? times.end : null;
  const stamp = times.scheduledAt ?? new Date(row.scheduledAt).toISOString();

  return {
    id: row.id,
    patientId: row.patientId,
    patientName: row.patientName,
    dentistId: row.dentistId,
    branchId: row.branchId,
    organizationId: row.organizationId,
    treatmentPlanId: row.treatmentPlanId ?? null,
    title: row.title,
    notes: row.notes,
    treatmentPriceOverrides: {},
    dentition: 'adult',
    status: row.status as VisitResponse['status'],
    scheduledAt: times.scheduledAt,
    endTime: times.endTime,
    checkedInAt: null,
    completedAt: null,
    patientArrived,
    patientArrivedAt: null,
    lateByMinutes: computeVisitLateByMinutes(
      row.status,
      times.startTime,
      patientArrived,
      new Date(nowMs),
      endDate
    ),
    cancellationReason: null,
    totalPrice: row.totalPrice,
    dentistName: row.dentistName,
    isDentistArchived: false,
    toothTreatments: [],
    stockItems: [],
    invoiceId: row.invoiceId,
    invoiceStatus:
      (row.invoiceStatus as InvoiceStatus | null | undefined) ?? null,
    invoicePaidAmount: row.invoicePaidAmount,
    createdAt: stamp,
    updatedAt: stamp
  };
}

export interface TodayVisit {
  id: string;
  patientId: string;
  dentistId: string;
  patientName: string;
  dentistName: string;
  startTime: Date;
  endTime: Date;
  status: VisitStatus;
  invoiceId?: string | null;
  invoiceStatus?: InvoiceStatus | null;
  isReadOnly?: boolean;
  raw: VisitResponse;
}

export function mapDashboardTodayRowToTodayVisit(
  row: DashboardTodayVisit,
  nowMs: number
): TodayVisit {
  const times = resolveVisitTimes(row);
  const raw = buildVisitResponse(row, nowMs, times);

  return {
    id: raw.id,
    patientId: raw.patientId,
    dentistId: raw.dentistId,
    patientName: raw.patientName,
    dentistName: raw.dentistName,
    startTime: times.startTime,
    endTime: times.end,
    status: raw.status,
    invoiceId: raw.invoiceId,
    invoiceStatus: raw.invoiceStatus ?? null,
    isReadOnly: false,
    raw
  };
}

export function mapTodayVisitToCalendarEvent(visit: TodayVisit): CalendarEvent {
  const raw = visit.raw;
  const patientArrived = raw.patientArrived ?? Boolean(raw.patientArrivedAt);
  const late = !patientArrived && isVisitLate(raw.lateByMinutes);

  return {
    id: visit.id,
    title: visit.patientName,
    startDate: visit.startTime.toISOString(),
    endDate: visit.endTime.toISOString(),
    patientName: visit.patientName,
    color: mapVisitCalendarColor(
      raw.status,
      raw.lateByMinutes ?? null,
      patientArrived
    ),
    description: raw.notes ?? '',
    user: {
      id: visit.dentistId,
      name: visit.dentistName,
      picturePath: null
    },
    patientId: visit.patientId,
    dentistId: visit.dentistId,
    visitId: visit.id,
    invoiceId: visit.invoiceId,
    invoiceStatus: visit.invoiceStatus,
    isReadOnly: visit.isReadOnly,
    isLate: late,
    lateByMinutes: raw.lateByMinutes ?? null,
    patientArrived,
    patientArrivedAt: raw.patientArrivedAt ?? null,
    status: visit.status
  };
}
