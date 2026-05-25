import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  CalendarView,
  RangeDays,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';
import { getInvoice } from '@/lib/convex/client-functions';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import type { DentistSummaryListResponse } from '@/lib/convex/data/dentists/types';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import {
  type UpdateVisitRequest,
  type VisitListResponse,
  isOptimisticVisit,
  hooks as visitsHooks
} from '@/lib/convex/data/visits';
import { getErrorMessage, handleError } from '@/lib/errors';
import {
  getReservationsBranchesListParams,
  getReservationsDentistsSummaryParams,
  getReservationsPatientsListParams,
  getReservationsPatientsSummaryParams
} from '@naab/shared/warmup-reservations';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { addMinutes } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { RESERVATIONS_NOTIFICATION_HIGHLIGHT_STORAGE_KEY } from '@/constants/core/notifications-popover';
import { useDefaultBranchId } from '@/hooks/common/default-branch';
import { useDeleteDialogState } from '@/hooks/common/delete-dialog-state';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import {
  openCreateVisitDialog,
  validateOpenedCreateVisitDialog
} from '@/stores/dialogs/create-visit-dialog-open';
import {
  type CreateVisitDialogOpenOptions,
  useDialogsStore
} from '@/stores/dialogs/store';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { filterEventsByView } from '@/utils/common/big-calendar';
import {
  executeBulkVisitDeletes,
  showBulkVisitDeleteToasts
} from '@/utils/common/bulk-visit-delete';
import { hasPendingVisitCreateMatchingEvent } from '@/utils/common/pending-visit-create-calendar';
import { getSystemTimeZone } from '@/utils/common/time-zone';
import { getTrimmedName } from '@/utils/common/trimmed-string';
import { mapVisitCalendarColor } from '@/utils/common/visit-status';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';
import { normalizePathname } from '@/utils/core/pathname';
import {
  type ReservationsCalendarView,
  getVisitQueryWindow
} from '@/utils/pages/_app/reservations/visit-query-window';

const DOCTOR_COLORS = [
  '#4f46e5',
  '#059669',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
  '#be185d',
  '#16a34a',
  '#ea580c',
  '#2563eb'
];
const DEFAULT_VISIT_DURATION_MINUTES = 30;
const RESERVATIONS_DEFAULT_VIEW: ReservationsCalendarView = 'doctor';
const RESERVATIONS_FILTER_RANGE_DAYS: RangeDays = 1;
const calendarDaySearchParamPattern = /^(\d{4})-(\d{2})-(\d{2})$/;

interface ReservationsNotificationHighlightTarget {
  visitIds: string[];
  scheduledAt: number | null;
}

interface ActiveReservationsRouteSearch {
  dentistId?: string;
  date?: string;
  view?: ReservationsCalendarView;
}

function getMustIncludeDentistId(
  ids: Array<string | null | undefined>
): string | undefined {
  return ids.find((id): id is string => !!id);
}

function generateDoctorColor(index: number): string {
  return DOCTOR_COLORS[index % DOCTOR_COLORS.length];
}

function parseCalendarDaySearchParam(value: string | null): Date | null {
  if (!value) {
    return null;
  }

  const match = value.match(calendarDaySearchParamPattern);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function parseCalendarViewSearchParam(
  value: string | null
): ReservationsCalendarView | null {
  return value === 'month' || value === 'doctor' ? value : null;
}

function formatCalendarDaySearchParam(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getActiveReservationsRouteSearch(
  pathname: string,
  search: unknown
): ActiveReservationsRouteSearch | null {
  if (normalizePathname(pathname) !== '/reservations') {
    return null;
  }

  if (!search || typeof search !== 'object' || Array.isArray(search)) {
    return {};
  }

  const searchRecord = search as Record<string, unknown>;

  return {
    dentistId:
      typeof searchRecord.dentistId === 'string'
        ? searchRecord.dentistId
        : undefined,
    date: typeof searchRecord.date === 'string' ? searchRecord.date : undefined,
    view:
      typeof searchRecord.view === 'string'
        ? (parseCalendarViewSearchParam(searchRecord.view) ?? undefined)
        : undefined
  };
}

function isReservationsWindowPathname(): boolean {
  return (
    typeof window !== 'undefined' &&
    normalizePathname(window.location.pathname) === '/reservations'
  );
}

function readInitialCalendarDateFromSearch(): Date | null {
  if (!isReservationsWindowPathname()) {
    return null;
  }

  return parseCalendarDaySearchParam(
    new URLSearchParams(window.location.search).get('date')
  );
}

function readInitialCalendarViewFromSearch(): ReservationsCalendarView {
  if (!isReservationsWindowPathname()) {
    return RESERVATIONS_DEFAULT_VIEW;
  }

  return (
    parseCalendarViewSearchParam(
      new URLSearchParams(window.location.search).get('view')
    ) ?? RESERVATIONS_DEFAULT_VIEW
  );
}

function readReservationsNotificationHighlight(): ReservationsNotificationHighlightTarget | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const rawValue = window.sessionStorage.getItem(
    RESERVATIONS_NOTIFICATION_HIGHLIGHT_STORAGE_KEY
  );
  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      rawValue
    ) as Partial<ReservationsNotificationHighlightTarget>;
    const visitIds = Array.isArray(parsed.visitIds)
      ? parsed.visitIds.filter(
          (visitId): visitId is string =>
            typeof visitId === 'string' && visitId.trim().length > 0
        )
      : [];
    const scheduledAt =
      typeof parsed.scheduledAt === 'number' &&
      Number.isFinite(parsed.scheduledAt)
        ? parsed.scheduledAt
        : null;

    return visitIds.length > 0 ? { visitIds, scheduledAt } : null;
  } catch {
    return null;
  }
}

function clearReservationsNotificationHighlight() {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.removeItem(
    RESERVATIONS_NOTIFICATION_HIGHLIGHT_STORAGE_KEY
  );
}

function getInitialSelectedDate(
  target: ReservationsNotificationHighlightTarget | null,
  urlDate: Date | null
): Date {
  if (urlDate) {
    return urlDate;
  }

  return target?.scheduledAt ? new Date(target.scheduledAt) : new Date();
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

function transformVisitToCalendarEvent(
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

const DEFAULT_VISIBLE_HOURS: VisibleHours = { from: 0, to: 24 };

const DEFAULT_WORKING_HOURS: WorkingHours = {
  0: { from: 9, to: 17 },
  1: { from: 9, to: 17 },
  2: { from: 9, to: 17 },
  3: { from: 9, to: 17 },
  4: { from: 9, to: 17 },
  5: { from: 9, to: 17 },
  6: { from: 9, to: 17 }
};

export function useReservationsCalendar() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const initialIsReservationsRouteActiveRef = useRef(
    isReservationsWindowPathname()
  );
  const initialCalendarDateRef = useRef(readInitialCalendarDateFromSearch());
  const initialCalendarViewRef = useRef(readInitialCalendarViewFromSearch());
  const initialRouteDateParamRef = useRef(
    initialCalendarDateRef.current
      ? formatCalendarDaySearchParam(initialCalendarDateRef.current)
      : null
  );
  const initialHighlightTargetRef = useRef(
    initialIsReservationsRouteActiveRef.current
      ? readReservationsNotificationHighlight()
      : null
  );
  const activeRouteSearch = useRouterState({
    select: (state) =>
      getActiveReservationsRouteSearch(
        state.location.pathname,
        state.location.search
      )
  });
  const isReservationsRouteActive = activeRouteSearch !== null;
  const [cachedDentistId, setCachedDentistId] = useState(
    activeRouteSearch?.dentistId
  );
  const storedCalendar = useUserPreferencesStore((state) => state.calendar);
  const [systemTimeZone, setSystemTimeZone] = useState(getSystemTimeZone);
  const clearPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.clearSelection
  );
  const setPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.setSelection
  );
  const [selectedDate, setSelectedDate] = useState<Date>(() =>
    getInitialSelectedDate(
      initialHighlightTargetRef.current,
      initialCalendarDateRef.current
    )
  );
  const [calendarView, setCalendarView] = useState<ReservationsCalendarView>(
    initialCalendarViewRef.current
  );
  const lastAppliedRouteDateRef = useRef<string | null>(
    initialRouteDateParamRef.current
  );
  const [reservationHighlightTarget, setReservationHighlightTarget] = useState(
    initialCalendarDateRef.current ? null : initialHighlightTargetRef.current
  );
  const [highlightedEventIds, setHighlightedEventIds] = useState<
    Set<CalendarEvent['id']>
  >(() => new Set());
  const highlightTimeoutRef = useRef<number | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [currentTimeScrollKey, setCurrentTimeScrollKey] = useState(() =>
    initialIsReservationsRouteActiveRef.current ? 1 : 0
  );
  const selectedDentistId = isReservationsRouteActive
    ? activeRouteSearch?.dentistId
    : cachedDentistId;
  const navigate = useNavigate();
  const updateVisitMutation = visitsHooks.useUpdateVisit({
    onError: (error) => {
      toast.error(getErrorMessage(error));
    }
  });
  const createVisitMutation = visitsHooks.useCreateVisit({
    onError: (error) => {
      clearPendingVisitCreateSelection();
      handleError(error);
    }
  });
  const deleteVisitMutation = visitsHooks.useDeleteVisit();
  const { dentistId: currentUserDentistId } = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const canCreateVisitForDentist = useCallback(
    (targetDentistId: string) => {
      return visitsTreatmentPlansPermissions.canCreateEditForDentist(
        targetDentistId
      );
    },
    [visitsTreatmentPlansPermissions]
  );

  useEffect(() => {
    if (!isReservationsRouteActive) {
      return;
    }

    void queryClient.prefetchQuery(
      patientQueries.summary(getReservationsPatientsSummaryParams(), true)
    );
    void queryClient.prefetchQuery(
      branchQueries.list(getReservationsBranchesListParams(), true)
    );
  }, [isReservationsRouteActive, queryClient]);

  useEffect(() => {
    if (isReservationsRouteActive) {
      setCachedDentistId(activeRouteSearch?.dentistId);
    }
  }, [activeRouteSearch?.dentistId, isReservationsRouteActive]);

  useLayoutEffect(() => {
    if (!isReservationsRouteActive) {
      return;
    }

    const routeDateParam = activeRouteSearch?.date ?? null;
    if (routeDateParam === lastAppliedRouteDateRef.current) {
      return;
    }

    lastAppliedRouteDateRef.current = routeDateParam;

    const routeDate = parseCalendarDaySearchParam(routeDateParam);
    if (routeDate) {
      setSelectedDate(routeDate);
    }
  }, [activeRouteSearch?.date, isReservationsRouteActive]);

  useLayoutEffect(() => {
    if (!isReservationsRouteActive) {
      return;
    }

    setCalendarView(activeRouteSearch?.view ?? RESERVATIONS_DEFAULT_VIEW);
  }, [activeRouteSearch?.view, isReservationsRouteActive]);

  const wasReservationsRouteActiveForScrollRef = useRef(
    isReservationsRouteActive
  );
  useLayoutEffect(() => {
    const wasReservationsRouteActive =
      wasReservationsRouteActiveForScrollRef.current;
    wasReservationsRouteActiveForScrollRef.current = isReservationsRouteActive;

    if (!isReservationsRouteActive || wasReservationsRouteActive) {
      return;
    }

    setCurrentTimeScrollKey((key) => key + 1);
  }, [isReservationsRouteActive]);

  const wasReservationsRouteActiveRef = useRef(isReservationsRouteActive);
  useEffect(() => {
    const wasReservationsRouteActive = wasReservationsRouteActiveRef.current;
    wasReservationsRouteActiveRef.current = isReservationsRouteActive;

    if (!isReservationsRouteActive || wasReservationsRouteActive) {
      return;
    }

    const highlightTarget = readReservationsNotificationHighlight();
    if (!highlightTarget) {
      return;
    }

    setReservationHighlightTarget(highlightTarget);

    if (highlightTarget.scheduledAt && !activeRouteSearch?.date) {
      setSelectedDate(new Date(highlightTarget.scheduledAt));
      lastAppliedRouteDateRef.current = null;
    }
  }, [activeRouteSearch?.date, isReservationsRouteActive]);

  useEffect(() => {
    const syncSystemTimeZone = () => {
      const nextTimeZone = getSystemTimeZone();
      setSystemTimeZone((currentTimeZone) =>
        currentTimeZone === nextTimeZone ? currentTimeZone : nextTimeZone
      );
    };

    syncSystemTimeZone();

    window.addEventListener('focus', syncSystemTimeZone);
    document.addEventListener('visibilitychange', syncSystemTimeZone);

    const intervalId = window.setInterval(syncSystemTimeZone, 60_000);

    return () => {
      window.removeEventListener('focus', syncSystemTimeZone);
      document.removeEventListener('visibilitychange', syncSystemTimeZone);
      window.clearInterval(intervalId);
    };
  }, []);

  const visitQueryWindow = useMemo(
    () => getVisitQueryWindow(selectedDate, calendarView),
    [calendarView, selectedDate]
  );
  const visitListParams = useMemo(
    () => ({
      start: visitQueryWindow.start.toISOString(),
      end: visitQueryWindow.end.toISOString(),
      sortBy: 'scheduledAt' as const,
      sortOrder: 'asc' as const
    }),
    [visitQueryWindow.end, visitQueryWindow.start]
  );

  const visitsQuery = visitsHooks.useGetVisits(visitListParams, {
    staleWhileRevalidate: true
  });
  const visitsData = visitsQuery.data;

  const mustIncludeDentistId = useMemo(
    () => getMustIncludeDentistId([selectedDentistId, currentUserDentistId]),
    [currentUserDentistId, selectedDentistId]
  );

  const dentistsQuery = dentistsHooks.useGetDentistsSummary(
    getReservationsDentistsSummaryParams(mustIncludeDentistId),
    { enabled: true }
  );
  const dentistsData = dentistsQuery.data;

  const patientsList = patientsHooks.useGetPatients(
    getReservationsPatientsListParams(),
    { enabled: isReservationsRouteActive }
  );
  const patientsCount = patientsList.data?.meta.total;
  const branchesQuery = branchesHooks.useGetBranches(
    getReservationsBranchesListParams(),
    { enabled: isReservationsRouteActive }
  );
  const branchOptions = useMemo(
    () => branchesQuery.data?.data ?? [],
    [branchesQuery.data?.data]
  );
  const defaultBranchId = useDefaultBranchId(branchOptions);
  const patientNameById = useMemo(() => {
    const map = new Map<string, string>();

    for (const patient of patientsList.data?.data ?? []) {
      const name = getTrimmedName(patient.fullName);
      if (name) {
        map.set(patient.id, name);
      }
    }

    return map;
  }, [patientsList.data?.data]);
  const calendarRenderers = useMemo(
    () =>
      dentistsQuery.isPending
        ? {
            doctorViewEmptyState: {
              title: t('common.loading'),
              description: undefined
            }
          }
        : undefined,
    [dentistsQuery.isPending, t]
  );

  const doctors = useMemo(() => {
    const doctorsMap = new Map<string, CalendarDoctor>();

    (dentistsData?.data ?? [])
      .filter((dentist) => dentist.isArchived !== true)
      .forEach((dentist) => {
        doctorsMap.set(
          dentist.id,
          transformDentistToCalendarDoctor(dentist, doctorsMap.size)
        );
      });

    (visitsData?.data ?? []).forEach((visit) => {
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
      visitsTreatmentPlansPermissions.canViewOwnScope &&
      !visitsTreatmentPlansPermissions.canViewAllScope &&
      currentUserDentistId
        ? allDoctors.filter((d) => d.id === currentUserDentistId)
        : allDoctors;

    if (!selectedDentistId) {
      return scopedDoctors;
    }

    const selectedIndex = scopedDoctors.findIndex(
      (doctor) => doctor.id === selectedDentistId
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
  }, [
    visitsTreatmentPlansPermissions,
    currentUserDentistId,
    selectedDentistId,
    dentistsData,
    visitsData
  ]);

  const resolvedCalendarTimeZone =
    storedCalendar.timeZoneMode === 'manual'
      ? storedCalendar.timeZone
      : systemTimeZone;

  const events = useMemo(() => {
    if (!visitsData) return [];

    const scopeOwnOnly =
      visitsTreatmentPlansPermissions.canViewOwnScope &&
      !visitsTreatmentPlansPermissions.canViewAllScope &&
      currentUserDentistId;

    const visitRows = scopeOwnOnly
      ? visitsData.data.filter((v) => v.dentistId === currentUserDentistId)
      : visitsData.data;

    return visitRows.map((visit) => {
      const isReadOnly =
        !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
          visit.dentistId
        );

      return transformVisitToCalendarEvent(visit, isReadOnly, patientNameById);
    });
  }, [
    visitsTreatmentPlansPermissions,
    visitsTreatmentPlansPermissions.canViewAllScope,
    visitsTreatmentPlansPermissions.canViewOwnScope,
    currentUserDentistId,
    patientNameById,
    visitsData
  ]);

  useEffect(() => {
    if (!reservationHighlightTarget) {
      return;
    }

    const targetVisitIds = new Set(reservationHighlightTarget.visitIds);
    const matchingEvents = events.filter((event) =>
      event.visitId
        ? targetVisitIds.has(event.visitId)
        : targetVisitIds.has(String(event.id))
    );
    if (matchingEvents.length === 0) {
      if (!visitsQuery.isLoading && !reservationHighlightTarget.scheduledAt) {
        clearReservationsNotificationHighlight();
        setReservationHighlightTarget(null);
      }

      return;
    }

    setSelectedDate(new Date(matchingEvents[0]!.startDate));
    setHighlightedEventIds(new Set(matchingEvents.map((event) => event.id)));
    clearReservationsNotificationHighlight();
    setReservationHighlightTarget(null);

    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }
    highlightTimeoutRef.current = window.setTimeout(() => {
      setHighlightedEventIds(new Set());
      highlightTimeoutRef.current = null;
    }, 2200);
  }, [events, reservationHighlightTarget, visitsQuery.isLoading]);

  useEffect(
    () => () => {
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
      }
    },
    []
  );

  const visitsInSelectedTimelineCount = useMemo(
    () =>
      filterEventsByView(
        events,
        selectedDate,
        'all',
        calendarView,
        0,
        RESERVATIONS_FILTER_RANGE_DAYS,
        resolvedCalendarTimeZone
      ).length,
    [calendarView, events, resolvedCalendarTimeZone, selectedDate]
  );

  const users: CalendarUser[] = useMemo(() => {
    return doctors.map((doctor) => ({
      id: doctor.id,
      name: doctor.name,
      picturePath: doctor.avatar
    }));
  }, [doctors]);

  useEffect(() => {
    const clearMatchedSelection = () => {
      const pendingVisitCreateSelection =
        usePendingVisitCreateStore.getState().selection;
      if (!pendingVisitCreateSelection) {
        return;
      }

      if (
        hasPendingVisitCreateMatchingEvent(events, pendingVisitCreateSelection)
      ) {
        clearPendingVisitCreateSelection();
      }
    };

    clearMatchedSelection();

    return usePendingVisitCreateStore.subscribe(clearMatchedSelection);
  }, [clearPendingVisitCreateSelection, events]);

  const handleSelectedDateChange = useCallback(
    (date: Date) => {
      const nextDateParam = formatCalendarDaySearchParam(date);

      lastAppliedRouteDateRef.current = nextDateParam;
      setSelectedDate(date);

      if (
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('date') ===
          nextDateParam
      ) {
        return;
      }

      void navigate({
        to: '/reservations',
        replace: true,
        search: (previousSearch) => ({
          ...previousSearch,
          date: nextDateParam
        })
      });
    },
    [navigate]
  );

  const handleCalendarViewChange = useCallback(
    (view: CalendarView) => {
      const reservationsView = parseCalendarViewSearchParam(view);
      if (!reservationsView) {
        return;
      }

      setCalendarView(reservationsView);

      void navigate({
        to: '/reservations',
        replace: true,
        search: (previousSearch) => ({
          ...previousSearch,
          view:
            reservationsView === RESERVATIONS_DEFAULT_VIEW
              ? undefined
              : reservationsView
        })
      });
    },
    [navigate]
  );

  const handleFullScreenToggle = useCallback(() => {
    setIsFullScreen((prev) => !prev);
  }, []);

  const getEventRouteTarget = useCallback((event: CalendarEvent) => {
    if (!event.patientId || !event.visitId) {
      return null;
    }

    return {
      patientId: event.patientId,
      visitId: event.visitId
    };
  }, []);

  const getPatientRouteTarget = useCallback((event: CalendarEvent) => {
    if (!event.patientId) {
      return null;
    }

    return { patientId: event.patientId };
  }, []);

  const getMutableVisitId = useCallback(
    (
      event: CalendarEvent,
      targetDentistIds: Array<string | null | undefined> = []
    ) => {
      if (event.isReadOnly) {
        return null;
      }
      if (
        !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
          event.dentistId
        )
      ) {
        return null;
      }
      const isReassigning = targetDentistIds.some(
        (targetDentistId) =>
          targetDentistId && targetDentistId !== event.dentistId
      );
      if (
        isReassigning &&
        !visitsTreatmentPlansPermissions.canChangeAssignedDentist
      ) {
        return null;
      }

      if (
        targetDentistIds.some(
          (targetDentistId) =>
            !!targetDentistId &&
            !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
              targetDentistId
            )
        )
      ) {
        return null;
      }
      if (!event.visitId || !event.patientId) {
        return null;
      }

      return String(event.visitId);
    },
    [visitsTreatmentPlansPermissions]
  );

  const getDeletableVisitId = useCallback(
    (event: CalendarEvent) => {
      if (event.isReadOnly) {
        return null;
      }
      if (
        !visitsTreatmentPlansPermissions.canDeleteVisitForDentist(
          event.dentistId
        )
      ) {
        return null;
      }
      if (!event.visitId || !event.patientId) {
        return null;
      }

      return String(event.visitId);
    },
    [visitsTreatmentPlansPermissions]
  );

  const updateVisit = useCallback(
    (
      event: CalendarEvent,
      update: UpdateVisitRequest,
      options?: { targetDentistIds?: Array<string | null | undefined> }
    ) => {
      const visitId = getMutableVisitId(event, options?.targetDentistIds);
      if (!visitId || !event.patientId) {
        return;
      }

      updateVisitMutation.mutate({
        visitId,
        patientId: event.patientId,
        body: update
      });
    },
    [getMutableVisitId, updateVisitMutation]
  );

  const navigateToEventVisit = useCallback(
    (event: CalendarEvent) => {
      const target = getEventRouteTarget(event);
      if (!target) {
        return;
      }

      preparePatientVisitHighlight(target.visitId);
      navigate({
        to: '/patients/$patientId',
        params: { patientId: target.patientId },
        search: { tab: 'teeth-diagram', visitId: target.visitId }
      });
    },
    [getEventRouteTarget, navigate]
  );

  const createVisitFromCalendarSlot = useCallback(
    (options: {
      startDate: Date;
      endDate: Date;
      doctorId: string;
      trackPendingSelection: boolean;
    }) => {
      const canCreateForSelectedDoctor = canCreateVisitForDentist(
        options.doctorId
      );
      if (!canCreateForSelectedDoctor) {
        toast.error(
          t(
            'patientDetail.createVisitDialog.noPermissionToast',
            "You don't have permission to create visits."
          )
        );

        return;
      }

      if (!defaultBranchId) {
        toast.error(
          t(
            'patientDetail.createVisitDialog.noBranchesToast',
            'No active branches available. Please add a branch first.'
          )
        );

        return;
      }

      if (options.trackPendingSelection) {
        setPendingVisitCreateSelection({
          startDate: options.startDate.toISOString(),
          endDate: options.endDate.toISOString(),
          dentistId: options.doctorId
        });
      }

      const dialogOptions = {
        date: options.startDate,
        hour: options.startDate.getHours(),
        minute: options.startDate.getMinutes(),
        endDate: options.endDate,
        dentistId: options.doctorId
      } as CreateVisitDialogOpenOptions;

      const solePatient =
        patientsCount === 1 && !patientsList.isPending
          ? patientsList.data?.data[0]
          : undefined;

      if (solePatient) {
        const selectedDoctor = doctors.find(
          (doctor) => doctor.id === options.doctorId
        );

        createVisitMutation.mutate({
          patientId: solePatient.id,
          dentistId: options.doctorId,
          branchId: defaultBranchId,
          title: getTrimmedName(solePatient.fullName) ?? null,
          notes: null,
          scheduledAt: options.startDate.toISOString(),
          endTime: options.endDate.toISOString(),
          optimisticContext: {
            patientName: getTrimmedName(solePatient.fullName) ?? '',
            dentistName: selectedDoctor?.name ?? ''
          }
        });

        return;
      }

      const opened = openCreateVisitDialog(dialogOptions, {
        canCreateVisit: canCreateForSelectedDoctor
      });
      if (!opened) {
        if (options.trackPendingSelection) {
          clearPendingVisitCreateSelection();
        }

        return;
      }

      void validateOpenedCreateVisitDialog(t, dialogOptions).then((isValid) => {
        if (!isValid && options.trackPendingSelection) {
          clearPendingVisitCreateSelection();
        }
      });
    },
    [
      canCreateVisitForDentist,
      clearPendingVisitCreateSelection,
      createVisitMutation,
      defaultBranchId,
      doctors,
      patientsCount,
      patientsList.data?.data,
      patientsList.isPending,
      setPendingVisitCreateSelection,
      t
    ]
  );

  const handleTimeSlotWithDoctorPress = useCallback(
    (date: Date, _hour: number, _minute: number, doctorId: string) => {
      const requestedStart = new Date(date);
      const requestedEnd = addMinutes(
        requestedStart,
        DEFAULT_VISIT_DURATION_MINUTES
      );

      createVisitFromCalendarSlot({
        startDate: requestedStart,
        endDate: requestedEnd,
        doctorId,
        trackPendingSelection: false
      });
    },
    [createVisitFromCalendarSlot]
  );

  const handleTimeSlotRangeWithDoctorSelect = useCallback(
    (startDate: Date, endDate: Date, doctorId: string) => {
      createVisitFromCalendarSlot({
        startDate,
        endDate,
        doctorId,
        trackPendingSelection: true
      });
    },
    [createVisitFromCalendarSlot]
  );

  const handleEventPress = useCallback(
    (event: CalendarEvent) => {
      navigateToEventVisit(event);
    },
    [navigateToEventVisit]
  );

  const handleEventDrop = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      updateVisit(event, {
        scheduledAt: newStartDate.toISOString(),
        endTime: newEndDate.toISOString()
      });
    },
    [updateVisit]
  );

  const handleEventResize = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      updateVisit(event, {
        scheduledAt: newStartDate.toISOString(),
        endTime: newEndDate.toISOString()
      });
    },
    [updateVisit]
  );

  const handleEventDoctorChange = useCallback(
    (
      event: CalendarEvent,
      newDoctorId: string,
      newStartDate: Date,
      newEndDate: Date
    ) => {
      const toDoctor = doctors.find((d) => d.id === newDoctorId);
      if (!toDoctor) return;

      updateVisit(
        event,
        {
          dentistId: newDoctorId,
          scheduledAt: newStartDate.toISOString(),
          endTime: newEndDate.toISOString()
        },
        { targetDentistIds: [newDoctorId] }
      );
    },
    [doctors, updateVisit]
  );

  const executeDeleteVisits = useCallback(
    async (eventsList: CalendarEvent[]) => {
      const targets = eventsList.flatMap((event) => {
        const visitId = getDeletableVisitId(event);
        if (!visitId || !event.patientId) {
          return [];
        }

        return [{ visitId, patientId: event.patientId }];
      });

      const result = await executeBulkVisitDeletes(targets, (target) =>
        deleteVisitMutation.mutateAsync(target)
      );
      showBulkVisitDeleteToasts(t, result);
    },
    [deleteVisitMutation.mutateAsync, getDeletableVisitId, t]
  );

  const deleteDialog = useDeleteDialogState(executeDeleteVisits);

  const handleEventsDelete = useCallback(
    (eventsToDelete: CalendarEvent[]) => {
      const deletableEvents = eventsToDelete.filter(
        (event) => getDeletableVisitId(event) !== null
      );

      deleteDialog.open(deletableEvents);
    },
    [deleteDialog.open, getDeletableVisitId]
  );

  const handlePatientArrivalChange = useCallback(
    (event: CalendarEvent, patientArrived: boolean) => {
      const visitId = getMutableVisitId(event);
      if (!visitId || !event.patientId) return;

      updateVisitMutation.mutate(
        {
          visitId,
          patientId: event.patientId,
          body: {
            patientArrived
          }
        },
        {
          onSuccess: () => {
            toast.success(
              patientArrived
                ? t('reservations.patientArrivalToast.arrived')
                : t('reservations.patientArrivalToast.notArrived')
            );
          }
        }
      );
    },
    [getMutableVisitId, updateVisitMutation, t]
  );

  const handleShowDetails = useCallback(
    (event: CalendarEvent) => {
      navigateToEventVisit(event);
    },
    [navigateToEventVisit]
  );

  const handleViewPatientPress = useCallback(
    (event: CalendarEvent) => {
      const target = getPatientRouteTarget(event);
      if (!target) return;

      navigate({
        to: '/patients/$patientId',
        params: { patientId: target.patientId }
      });
    },
    [getPatientRouteTarget, navigate]
  );

  const handlePayInvoicePress = useCallback(async (event: CalendarEvent) => {
    if (!event.invoiceId) return;
    if (isOptimisticInvoiceId(event.invoiceId)) return;
    if (event.invoiceStatus === 'paid') {
      return;
    }

    try {
      const invoice = await getInvoice(event.invoiceId);
      const shouldOpenOnSuccessStep = invoice.status === 'paid';
      useDialogsStore.getState().open('payment', {
        invoice: invoice as never,
        defaultStep: shouldOpenOnSuccessStep ? 2 : 0,
        source: 'sales',
        visitDetails: null
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, []);

  return {
    isActive: isReservationsRouteActive,
    events,
    highlightedEventIds,
    users,
    doctors,
    calendarView,
    selectedDate,
    isFullScreen,
    visibleHours: DEFAULT_VISIBLE_HOURS,
    workingHours: DEFAULT_WORKING_HOURS,
    currentTimeScrollKey,
    isLoading: visitsQuery.isLoading,
    handleCalendarViewChange,
    handleSelectedDateChange,
    handleFullScreenToggle,
    handleTimeSlotWithDoctorPress: handleTimeSlotWithDoctorPress,
    handleTimeSlotRangeWithDoctorSelect: handleTimeSlotRangeWithDoctorSelect,
    canCreateInDoctorColumn: canCreateVisitForDentist,
    handleEventPress: handleEventPress,
    handlePatientArrivalChange: handlePatientArrivalChange,
    handleShowDetails: handleShowDetails,
    handleViewPatientPress: handleViewPatientPress,
    handlePayInvoicePress: handlePayInvoicePress,
    handleEventDrop: handleEventDrop,
    handleEventResize: handleEventResize,
    handleEventDoctorChange:
      visitsTreatmentPlansPermissions.canChangeAssignedDentist
        ? handleEventDoctorChange
        : undefined,
    handleEventsDelete: handleEventsDelete,
    deleteVisitDialog: {
      isOpen: deleteDialog.isOpen,
      isConfirming: deleteDialog.isConfirming,
      events: deleteDialog.items,
      closeDialog: deleteDialog.close,
      confirmDelete: deleteDialog.confirm
    },
    calendarRenderers,
    patientsCount,
    visitsInSelectedTimelineCount
  };
}
