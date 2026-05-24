import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  CalendarEvent,
  CalendarUser
} from '@/@types/common/big-calendar';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { getErrorMessage, handleError } from '@/lib/errors';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDefaultBranchId } from '@/hooks/common/default-branch';
import { useDeleteDialogState } from '@/hooks/common/delete-dialog-state';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import {
  DEFAULT_VISIBLE_HOURS,
  DEFAULT_WORKING_HOURS,
  RESERVATIONS_DEFAULT_VIEW,
  RESERVATIONS_FILTER_RANGE_DAYS
} from '@/hooks/pages/_app/reservations/reservations-calendar.constants';
import {
  clearReservationsNotificationHighlight,
  getInitialSelectedDate,
  readReservationsNotificationHighlight,
  type ReservationsNotificationHighlightTarget
} from '@/hooks/pages/_app/reservations/reservations-calendar.notification-highlight';
import {
  formatCalendarDaySearchParam,
  getActiveReservationsRouteSearch,
  isReservationsWindowPathname,
  parseCalendarDaySearchParam,
  readInitialCalendarDateFromSearch,
  readInitialCalendarViewFromSearch
} from '@/hooks/pages/_app/reservations/reservations-calendar.route';
import {
  buildReservationsCalendarDoctors,
  buildReservationsCalendarEvents,
  getMustIncludeDentistId
} from '@/hooks/pages/_app/reservations/reservations-calendar.transforms';
import { useReservationsCalendarEventHandlers } from '@/hooks/pages/_app/reservations/use-reservations-calendar-event-handlers';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { filterEventsByView } from '@/utils/common/big-calendar';
import { hasPendingVisitCreateMatchingEvent } from '@/utils/common/pending-visit-create-calendar';
import { getSystemTimeZone } from '@/utils/common/time-zone';
import { getTrimmedName } from '@/utils/common/trimmed-string';
import {
  getReservationsBranchesListParams,
  getReservationsDentistsSummaryParams,
  getReservationsPatientsListParams,
  getReservationsPatientsSummaryParams
} from '@naab/shared/warmup-reservations';
import {
  type ReservationsCalendarView,
  getVisitQueryWindow
} from '@/utils/pages/_app/reservations/visit-query-window';

export function useReservationsCalendar() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const paymentDialog = usePaymentDialog();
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
  const [reservationHighlightTarget, setReservationHighlightTarget] =
    useState<ReservationsNotificationHighlightTarget | null>(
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
  const updateVisitMutation = visitsHooks.useUpdateVisit({
    onError: (error) => {
      toast.error(getErrorMessage(error));
    }
  });
  const createVisitMutation = visitsHooks.useCreateVisit({
    onError: (error) => {
      setPendingVisitCreateSelection(null);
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

  const doctors = useMemo(
    () =>
      buildReservationsCalendarDoctors({
        dentistsData,
        visitsData,
        canViewOwnScope: visitsTreatmentPlansPermissions.canViewOwnScope,
        canViewAllScope: visitsTreatmentPlansPermissions.canViewAllScope,
        currentUserDentistId,
        selectedDentistId
      }),
    [
      currentUserDentistId,
      dentistsData,
      selectedDentistId,
      visitsData,
      visitsTreatmentPlansPermissions.canViewAllScope,
      visitsTreatmentPlansPermissions.canViewOwnScope
    ]
  );

  const resolvedCalendarTimeZone =
    storedCalendar.timeZoneMode === 'manual'
      ? storedCalendar.timeZone
      : systemTimeZone;

  const events = useMemo(
    () =>
      buildReservationsCalendarEvents({
        visitsData,
        canViewOwnScope: visitsTreatmentPlansPermissions.canViewOwnScope,
        canViewAllScope: visitsTreatmentPlansPermissions.canViewAllScope,
        currentUserDentistId,
        canMutateVisitForDentist:
          visitsTreatmentPlansPermissions.canMutateVisitForDentist,
        patientNameById
      }),
    [
      currentUserDentistId,
      patientNameById,
      visitsData,
      visitsTreatmentPlansPermissions
    ]
  );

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

    const firstMatch = matchingEvents[0];
    if (firstMatch) {
      setSelectedDate(new Date(firstMatch.startDate));
    }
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
        setPendingVisitCreateSelection(null);
      }
    };

    clearMatchedSelection();

    return usePendingVisitCreateStore.subscribe(clearMatchedSelection);
  }, [setPendingVisitCreateSelection, events]);

  const onSelectedDateRouteSync = useCallback((dateParam: string) => {
    lastAppliedRouteDateRef.current = dateParam;
  }, []);

  const calendarEventHandlers = useReservationsCalendarEventHandlers({
    t,
    navigate,
    doctors,
    defaultBranchId,
    patientsCount,
    patientsListData: patientsList.data?.data,
    patientsListIsPending: patientsList.isPending,
    visitsTreatmentPlansPermissions,
    canCreateVisitForDentist,
    createVisitMutation,
    updateVisitMutation,
    deleteVisitMutation,
    paymentDialog,
    setPendingVisitCreateSelection,
    onSelectedDateRouteSync
  });

  const deleteDialog = useDeleteDialogState(
    calendarEventHandlers.executeDeleteVisits
  );

  const handleEventsDelete = useCallback(
    (eventsToDelete: CalendarEvent[]) => {
      const deletableEvents = eventsToDelete.filter(
        (event) => calendarEventHandlers.getDeletableVisitId(event) !== null
      );

      deleteDialog.open(deletableEvents);
    },
    [calendarEventHandlers, deleteDialog.open]
  );

  const handleFullScreenToggle = useCallback(() => {
    setIsFullScreen((prev) => !prev);
  }, []);

  const handleCalendarViewChange = useCallback(
    (
      view: Parameters<
        typeof calendarEventHandlers.handleCalendarViewChange
      >[0]
    ) => {
      const reservationsView =
        view === 'month' || view === 'doctor' ? view : null;
      if (!reservationsView) {
        return;
      }

      setCalendarView(reservationsView);
      calendarEventHandlers.handleCalendarViewChange(view);
    },
    [calendarEventHandlers]
  );

  const handleSelectedDateChange = useCallback(
    (date: Date) => {
      setSelectedDate(date);
      calendarEventHandlers.handleSelectedDateChange(date);
    },
    [calendarEventHandlers]
  );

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
    handleTimeSlotWithDoctorPress:
      calendarEventHandlers.handleTimeSlotWithDoctorPress,
    handleTimeSlotRangeWithDoctorSelect:
      calendarEventHandlers.handleTimeSlotRangeWithDoctorSelect,
    canCreateInDoctorColumn: canCreateVisitForDentist,
    handleEventPress: calendarEventHandlers.handleEventPress,
    handlePatientArrivalChange: calendarEventHandlers.handlePatientArrivalChange,
    handleShowDetails: calendarEventHandlers.handleShowDetails,
    handleViewPatientPress: calendarEventHandlers.handleViewPatientPress,
    handlePayInvoicePress: calendarEventHandlers.handlePayInvoicePress,
    handleEventDrop: calendarEventHandlers.handleEventDrop,
    handleEventResize: calendarEventHandlers.handleEventResize,
    handleEventDoctorChange:
      visitsTreatmentPlansPermissions.canChangeAssignedDentist
        ? calendarEventHandlers.handleEventDoctorChange
        : undefined,
    handleEventsDelete,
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
