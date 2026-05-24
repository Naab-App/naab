import type { CalendarDoctor, CalendarEvent } from '@/@types/common/big-calendar';
import type { DentistSummaryListResponse } from '@/lib/convex/data/dentists/types';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { isOptimisticVisit, type VisitListResponse } from '@/lib/convex/data/visits';
import { addMinutes } from 'date-fns';
import {
  DEFAULT_VISIT_DURATION_MINUTES,
  DOCTOR_COLORS
} from '@/hooks/pages/_app/reservations/reservations-calendar.constants';
import { getTrimmedName } from '@/utils/common/trimmed-string';
import { mapVisitCalendarColor } from '@/utils/common/visit-status';

export function getMustIncludeDentistId(
  ids: Array<string | null | undefined>
): string | undefined {
  return ids.find((id): id is string => !!id);
}

function generateDoctorColor(index: number): string {
  return DOCTOR_COLORS[index % DOCTOR_COLORS.length];
}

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

function transformDentistToCalendarDoctor(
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

interface BuildReservationsCalendarDoctorsParams {
  dentistsData: DentistSummaryListResponse | undefined;
  visitsData: VisitListResponse | undefined;
  canViewOwnScope: boolean;
  canViewAllScope: boolean;
  currentUserDentistId: string | null;
  selectedDentistId: string | undefined;
}

export function buildReservationsCalendarDoctors(
  params: BuildReservationsCalendarDoctorsParams
): CalendarDoctor[] {
  const doctorsMap = new Map<string, CalendarDoctor>();

  (params.dentistsData?.data ?? [])
    .filter((dentist) => dentist.isArchived !== true)
    .forEach((dentist) => {
      doctorsMap.set(
        dentist.id,
        transformDentistToCalendarDoctor(dentist, doctorsMap.size)
      );
    });

  (params.visitsData?.data ?? []).forEach((visit) => {
    if (visit.isDentistArchived === true) {
      return;
    }
    if (doctorsMap.has(visit.dentistId)) {
      return;
    }

    doctorsMap.set(visit.dentistId, {
      id: visit.dentistId,
      name: getTrimmedName(visit.dentistName) ?? 'Unknown',
      avatar: null,
      specialty: '',
      color: generateDoctorColor(doctorsMap.size),
      isArchived: false
    });
  });

  const allDoctors = Array.from(doctorsMap.values());
  const scopedDoctors =
    params.canViewOwnScope &&
    !params.canViewAllScope &&
    params.currentUserDentistId
      ? allDoctors.filter((d) => d.id === params.currentUserDentistId)
      : allDoctors;

  if (!params.selectedDentistId) {
    return scopedDoctors;
  }

  const selectedIndex = scopedDoctors.findIndex(
    (doctor) => doctor.id === params.selectedDentistId
  );
  if (selectedIndex === -1) {
    return scopedDoctors;
  }

  const selectedDoctor = scopedDoctors[selectedIndex];

  return [
    selectedDoctor,
    ...scopedDoctors.slice(0, selectedIndex),
    ...scopedDoctors.slice(selectedIndex + 1)
  ];
}

interface BuildReservationsCalendarEventsParams {
  visitsData: VisitListResponse | undefined;
  canViewOwnScope: boolean;
  canViewAllScope: boolean;
  currentUserDentistId: string | null;
  canMutateVisitForDentist: (dentistId: string) => boolean;
  patientNameById: ReadonlyMap<string, string>;
}

export function buildReservationsCalendarEvents(
  params: BuildReservationsCalendarEventsParams
): CalendarEvent[] {
  if (!params.visitsData) {
    return [];
  }

  const scopeOwnOnly =
    params.canViewOwnScope &&
    !params.canViewAllScope &&
    params.currentUserDentistId;

  const visitRows = scopeOwnOnly
    ? params.visitsData.data.filter(
        (visit) => visit.dentistId === params.currentUserDentistId
      )
    : params.visitsData.data;

  return visitRows.map((visit) => {
    const isReadOnly = !params.canMutateVisitForDentist(visit.dentistId);

    return transformVisitToCalendarEvent(visit, isReadOnly, params.patientNameById);
  });
}
