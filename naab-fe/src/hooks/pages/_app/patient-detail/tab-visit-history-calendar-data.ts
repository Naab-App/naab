import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser
} from '@/@types/common/big-calendar';
import type { DentistSummaryListResponse } from '@/lib/convex/data/dentists/types';
import type { VisitListItem } from '@/lib/convex/data/visits';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { isOptimisticVisit } from '@/lib/convex/data/visits';
import { addMinutes } from 'date-fns';
import type { VisitsTreatmentPlansPermissionsState } from '@/hooks/common/visits-treatment-plans-permissions';
import {
  isVisitLate,
  mapVisitCalendarColor
} from '@/utils/common/visit-status';
import {
  TAB_VISIT_HISTORY_DEFAULT_DURATION_MINUTES,
  tabVisitHistoryDoctorColor
} from '@/hooks/pages/_app/patient-detail/tab-visit-history.constants';

type DentistSummaryListItem = DentistSummaryListResponse['data'][number];

interface TabVisitHistoryPatientDentist {
  id: string;
  user?: { name?: string | null; image?: string | null } | null;
  specialization?: string | null;
  color?: string | null;
  isArchived?: boolean | null;
}

export interface BuildTabVisitHistoryCalendarDataInput {
  fallbackPatientName?: string;
  patientDentists: TabVisitHistoryPatientDentist[];
  dentistOptions: DentistSummaryListItem[];
  visits: VisitListItem[];
  ownScopeDentistId: string | null;
  visitsTreatmentPlansPermissions: VisitsTreatmentPlansPermissionsState;
  labels: {
    unknownPatient: string;
    unknownDentist: string;
  };
}

export interface TabVisitHistoryCalendarData {
  doctors: CalendarDoctor[];
  users: CalendarUser[];
  events: CalendarEvent[];
}

export function buildTabVisitHistoryCalendarData(
  input: BuildTabVisitHistoryCalendarDataInput
): TabVisitHistoryCalendarData {
  const resolvedFallbackPatientName =
    input.fallbackPatientName?.trim() || input.labels.unknownPatient;
  const fallbackDentist = input.labels.unknownDentist;
  const doctorsMap = new Map<string, CalendarDoctor>();
  const usersMap = new Map<string, CalendarUser>();

  input.patientDentists.forEach((doctor, index) => {
    const name = doctor.user?.name?.trim() || fallbackDentist;
    const avatar = doctor.user?.image ?? null;

    doctorsMap.set(doctor.id, {
      id: doctor.id,
      name,
      avatar,
      specialty: doctor.specialization ?? '',
      color: doctor.color ?? tabVisitHistoryDoctorColor(index),
      isArchived: doctor.isArchived === true
    });
    usersMap.set(doctor.id, {
      id: doctor.id,
      name,
      picturePath: avatar
    });
  });

  const scopeOwnOnly =
    input.visitsTreatmentPlansPermissions.canViewOwnScope &&
    !input.visitsTreatmentPlansPermissions.canViewAllScope &&
    input.ownScopeDentistId;
  const visits = scopeOwnOnly
    ? input.visits.filter((visit) => visit.dentistId === input.ownScopeDentistId)
    : input.visits;

  visits.forEach((visit) => {
    if (doctorsMap.has(visit.dentistId)) return;

    const summaryDentist = input.dentistOptions.find(
      (dentist) => dentist.id === visit.dentistId
    );
    const name =
      summaryDentist?.user?.name?.trim() ||
      visit.dentistName ||
      fallbackDentist;
    const avatar = summaryDentist?.user?.image ?? null;

    doctorsMap.set(visit.dentistId, {
      id: visit.dentistId,
      name,
      avatar,
      specialty: summaryDentist?.specialization ?? '',
      color: summaryDentist?.color ?? tabVisitHistoryDoctorColor(doctorsMap.size),
      isArchived:
        summaryDentist?.isArchived === true || visit.isDentistArchived === true
    });
    usersMap.set(visit.dentistId, {
      id: visit.dentistId,
      name,
      picturePath: avatar
    });
  });

  const fallbackUser: CalendarUser = {
    id: 'unknown',
    name: fallbackDentist,
    picturePath: null
  };

  const visitEvents: CalendarEvent[] = visits
    .filter((visit) => !!visit.scheduledAt)
    .map((visit) => {
      const isOptimistic = isOptimisticVisit(visit);
      const invoiceId = isOptimisticInvoiceId(visit.invoiceId)
        ? null
        : (visit.invoiceId ?? null);
      const user = usersMap.get(visit.dentistId) ?? fallbackUser;
      const startDate = visit.scheduledAt as string;
      const endDate =
        visit.endTime ??
        addMinutes(
          new Date(startDate),
          TAB_VISIT_HISTORY_DEFAULT_DURATION_MINUTES
        ).toISOString();

      const patientArrived = visit.patientArrived ?? !!visit.patientArrivedAt;
      const late = !patientArrived && isVisitLate(visit.lateByMinutes);

      return {
        id: visit.id,
        title: visit.title ?? null,
        patientName: resolvedFallbackPatientName,
        description: visit.notes ?? '',
        startDate,
        endDate,
        color: mapVisitCalendarColor(
          visit.status,
          visit.lateByMinutes ?? null,
          patientArrived
        ),
        user,
        patientId: visit.patientId,
        dentistId: visit.dentistId,
        visitId: isOptimistic ? null : visit.id,
        status: visit.status,
        invoiceId,
        invoiceStatus: visit.invoiceStatus ?? null,
        isReadOnly:
          isOptimistic ||
          !input.visitsTreatmentPlansPermissions.canMutateVisitForDentist(
            visit.dentistId
          ),
        readOnlyReasons: [],
        isLate: late,
        lateByMinutes: visit.lateByMinutes ?? null,
        patientArrived,
        patientArrivedAt: visit.patientArrivedAt ?? null
      };
    });

  const scopedDentistId = scopeOwnOnly ? input.ownScopeDentistId : null;

  return {
    doctors:
      scopedDentistId != null
        ? Array.from(doctorsMap.values()).filter(
            (doctor) => doctor.id === scopedDentistId
          )
        : Array.from(doctorsMap.values()),
    users:
      scopedDentistId != null
        ? Array.from(usersMap.values()).filter(
            (user) => user.id === scopedDentistId
          )
        : Array.from(usersMap.values()),
    events: visitEvents
  };
}
