import type { CalendarDoctor, CalendarEvent } from '@/@types/common/big-calendar';
import type { DentistSummaryListResponse } from '@/lib/convex/data/dentists/types';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import type { VisitListResponse } from '@/lib/convex/data/visits';
import { isOptimisticVisit } from '@/lib/convex/data/visits';
import { addMinutes } from 'date-fns';
import {
  DEFAULT_VISIT_DURATION_MINUTES,
  generateDoctorColor
} from '@/hooks/pages/_app/reservations/reservations-calendar.constants';
import { getTrimmedName } from '@/utils/common/trimmed-string';
import { mapVisitCalendarColor } from '@/utils/common/visit-status';

type ApiDentist = DentistSummaryListResponse['data'][number];
type ApiVisit = VisitListResponse['data'][number];
type ApiVisitWithPatientName = ApiVisit & {
  patientName?: string | null;
  patient?: { fullName?: string | null } | null;
};

function resolveVisitPatientName(
  visit: ApiVisit,
  patientNameById?: ReadonlyMap<string, string>
): string {
  const visitWithPatientName = visit as ApiVisitWithPatientName;

  return (
    getTrimmedName(visitWithPatientName.patientName) ??
    getTrimmedName(visitWithPatientName.patient?.fullName) ??
    (visit.patientId ? patientNameById?.get(visit.patientId) : undefined) ??
    getTrimmedName(visit.title) ??
    ''
  );
}

export function transformDentistToCalendarDoctor(
  dentist: ApiDentist,
  index: number
): CalendarDoctor {
  return {
    id: dentist.id,
    name: dentist.user?.name ?? 'Unknown',
    avatar: dentist.user?.image ?? null,
    specialty: dentist.specialization ?? '',
    color: dentist.color ?? generateDoctorColor(index),
    isArchived: dentist.isArchived === true
  };
}

export function transformVisitToCalendarEvent(
  visit: ApiVisit,
  isReadOnly = false,
  patientNameById?: ReadonlyMap<string, string>
): CalendarEvent {
  const isOptimistic = isOptimisticVisit(visit);
  const invoiceId = isOptimisticInvoiceId(visit.invoiceId)
    ? null
    : (visit.invoiceId ?? null);
  const patientName = resolveVisitPatientName(visit, patientNameById);
  const patientArrived = visit.patientArrived ?? !!visit.patientArrivedAt;
  const startDate = visit.scheduledAt ?? new Date().toISOString();
  const endDate =
    visit.endTime ??
    addMinutes(
      new Date(startDate),
      DEFAULT_VISIT_DURATION_MINUTES
    ).toISOString();

  return {
    id: visit.id,
    title: visit.title ?? null,
    startDate,
    endDate,
    patientName,
    color: mapVisitCalendarColor(
      visit.status,
      visit.lateByMinutes ?? null,
      patientArrived
    ),
    description: visit.notes ?? '',
    dentistId: visit.dentistId,
    patientId: visit.patientId,
    visitId: isOptimistic ? null : visit.id,
    user: {
      id: visit.dentistId,
      name: visit.dentistName ?? '',
      picturePath: null
    },
    invoiceId,
    invoiceStatus: visit.invoiceStatus ?? null,
    isReadOnly: isReadOnly || isOptimistic,
    readOnlyReasons: [],
    isLate: false,
    lateByMinutes: visit.lateByMinutes ?? null,
    patientArrived,
    patientArrivedAt: visit.patientArrivedAt ?? null,
    status: visit.status
  };
}
