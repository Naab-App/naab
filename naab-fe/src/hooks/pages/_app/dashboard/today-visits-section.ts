import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import {
  type DashboardTodayVisit,
  hooks as dashboardHooks
} from '@/lib/convex/data/dashboard';
import type {
  InvoiceListItem,
  InvoiceStatus
} from '@/lib/convex/data/invoices';
import { getPaymentInvoiceFromCache } from '@/lib/convex/data/invoices/hooks';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import type {
  VisitListResponse,
  VisitResponse,
  VisitStatus
} from '@/lib/convex/data/visits';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { getErrorMessage } from '@/lib/errors';
import { useNavigate } from '@tanstack/react-router';
import { addMinutes, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FALLBACK_VISIT_END_DURATION_MINUTES } from '@/constants/pages/_app/visits';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import {
  executeBulkVisitDeletes,
  showBulkVisitDeleteToasts
} from '@/utils/common/bulk-visit-delete';
import {
  computeVisitLateByMinutes,
  isVisitLate,
  isVisitPatientAttendanceToggleable,
  mapVisitCalendarColor
} from '@/utils/common/visit-status';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';
import { fetchPaymentInvoiceForVisit } from '@/utils/pages/_app/sales/fetch-payment-invoice-for-visit';
import { useQueryClient } from '@tanstack/react-query';

type ApiVisit = VisitListResponse['data'][number];

function toIso(ms: number | null | undefined): string | null {
  if (ms == null || Number.isNaN(ms)) {
    return null;
  }

  return new Date(ms).toISOString();
}

function convexTodayRowToVisitResponse(
  row: DashboardTodayVisit,
  nowMs: number
): VisitResponse {
  const scheduledAt = toIso(row.scheduledAt);
  const endTimeIso = toIso(row.endTime);
  const patientArrived = row.patientArrived ?? row.patientArrivedAt !== null;
  const scheduledDate = scheduledAt
    ? new Date(scheduledAt)
    : new Date(row.scheduledAt);
  const endDate = endTimeIso ? new Date(endTimeIso) : null;
  const lateByMinutes = computeVisitLateByMinutes(
    row.status,
    scheduledDate,
    patientArrived,
    new Date(nowMs),
    endDate
  );
  const stamp = scheduledAt ?? new Date(row.scheduledAt).toISOString();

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
    scheduledAt,
    endTime: endTimeIso,
    checkedInAt: null,
    completedAt: null,
    patientArrived,
    patientArrivedAt: null,
    lateByMinutes,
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

function getTodayVisitsReferenceTimestampMs(
  nowMs: number,
  timezoneOffsetMinutes: number
): number {
  const localNow = nowMs - timezoneOffsetMinutes * 60 * 1000;
  const localDate = new Date(localNow);

  return (
    Date.UTC(
      localDate.getUTCFullYear(),
      localDate.getUTCMonth(),
      localDate.getUTCDate(),
      12,
      0,
      0,
      0
    ) +
    timezoneOffsetMinutes * 60 * 1000
  );
}

function convexTodayRowToTodayVisit(
  row: DashboardTodayVisit,
  nowMs: number
): TodayVisit {
  const raw = convexTodayRowToVisitResponse(row, nowMs);
  const startTime = raw.scheduledAt
    ? parseISO(raw.scheduledAt)
    : new Date(row.scheduledAt);
  const endTime = raw.endTime
    ? parseISO(raw.endTime)
    : addMinutes(startTime, FALLBACK_VISIT_END_DURATION_MINUTES);

  return {
    id: row.id,
    patientId: row.patientId,
    dentistId: row.dentistId,
    patientName: row.patientName,
    dentistName: row.dentistName,
    startTime,
    endTime,
    treatment: row.notes ?? '',
    status: raw.status,
    treatmentPlanId: raw.treatmentPlanId ?? null,
    invoiceId: row.invoiceId,
    invoiceStatus: raw.invoiceStatus ?? null,
    isReadOnly: false,
    raw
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
  treatment: string;
  status: VisitStatus;
  treatmentPlanId?: string | null;
  invoiceId?: string | null;
  invoiceStatus?: InvoiceStatus | null;
  isReadOnly?: boolean;
  raw: ApiVisit;
}

function mapVisitToCalendarEvent(visit: TodayVisit): CalendarEvent {
  const raw = visit.raw;
  const patientArrived = raw.patientArrived ?? !!raw.patientArrivedAt;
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
    description: visit.treatment,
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

export type TodayVisitsSectionHook = ReturnType<typeof useTodayVisitsSection>;

export function useTodayVisitsSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const paymentDialog = usePaymentDialog();
  const queryClient = useQueryClient();
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const allowedToFetchTodayVisits =
    permissions.isPermissionsReady && visitsTreatmentPlansPermissions.canView;
  const [clockMs, setClockMs] = useState(() => Date.now());
  const [pendingDeleteVisits, setPendingDeleteVisits] = useState<TodayVisit[]>(
    []
  );
  const [isDeleteConfirming, setIsDeleteConfirming] = useState(false);

  const isEnabled = allowedToFetchTodayVisits;
  const timezoneOffsetMinutes = useMemo(
    () => new Date().getTimezoneOffset(),
    []
  );
  const [referenceTimestamp, setReferenceTimestamp] = useState(() =>
    getTodayVisitsReferenceTimestampMs(Date.now(), timezoneOffsetMinutes)
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockMs(Date.now());
    }, 60_000);

    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = getTodayVisitsReferenceTimestampMs(
        Date.now(),
        timezoneOffsetMinutes
      );
      setReferenceTimestamp((previous) =>
        previous === next ? previous : next
      );
    }, 60_000);

    return () => window.clearInterval(id);
  }, [timezoneOffsetMinutes]);

  const todayVisitsQuery = dashboardHooks.useGetDashboardTodayVisits(
    {
      referenceTimestamp,
      timezoneOffsetMinutes
    },
    { enabled: isEnabled }
  );
  const liveTodayVisits = todayVisitsQuery.data;

  const updateVisit = visitsHooks.useUpdateVisit({
    onError: (error) => {
      toast.error(getErrorMessage(error));
    }
  });

  const deleteVisit = visitsHooks.useDeleteVisit();

  const visits = useMemo(() => {
    if (!liveTodayVisits) {
      return [];
    }

    const mapped = liveTodayVisits.map((row) =>
      convexTodayRowToTodayVisit(row, clockMs)
    );
    const ownScopeOnly =
      visitsTreatmentPlansPermissions.canViewOwnScope &&
      !visitsTreatmentPlansPermissions.canViewAllScope &&
      permissions.dentistId;

    const filtered = ownScopeOnly
      ? mapped.filter((v) => v.dentistId === permissions.dentistId)
      : mapped;

    return filtered
      .map((v) => ({
        ...v,
        isReadOnly: !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
          v.dentistId
        )
      }))
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }, [
    clockMs,
    visitsTreatmentPlansPermissions,
    visitsTreatmentPlansPermissions.canViewAllScope,
    visitsTreatmentPlansPermissions.canViewOwnScope,
    liveTodayVisits,
    permissions.dentistId
  ]);

  const handleVisitClick = useCallback(
    (visit: TodayVisit) => {
      if (!visit.patientId) return;

      preparePatientVisitHighlight(visit.id);
      navigate({
        to: '/patients/$patientId',
        params: { patientId: visit.patientId },
        search: { tab: 'teeth-diagram', visitId: visit.id }
      });
    },
    [navigate]
  );

  const handleVisitHover = useCallback((_visit: TodayVisit) => undefined, []);

  const handleViewPatient = useCallback(
    (visit: TodayVisit) => {
      if (!visit.patientId) return;
      navigate({
        to: '/patients/$patientId',
        params: { patientId: visit.patientId }
      });
    },
    [navigate]
  );

  const handlePatientArrivalChange = useCallback(
    (visit: TodayVisit, patientArrived: boolean) => {
      if (!visit.patientId || !visit.id) return;
      if (
        !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
          visit.dentistId
        )
      )
        return;
      if (!isVisitPatientAttendanceToggleable(visit.status)) return;

      updateVisit.mutate(
        {
          visitId: visit.id,
          patientId: visit.patientId,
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
    [visitsTreatmentPlansPermissions, t, updateVisit]
  );

  const handlePayInvoice = useCallback(
    async (visit: TodayVisit) => {
      if (!visit.invoiceId && !visit.treatmentPlanId) return;
      if (visit.invoiceId && isOptimisticInvoiceId(visit.invoiceId)) return;
      if (visit.invoiceStatus === 'paid') {
        return;
      }

      try {
        const cachedInvoice = getPaymentInvoiceFromCache(queryClient, {
          invoiceId: visit.invoiceId,
          treatmentPlanId: visit.treatmentPlanId
        });
        const invoice =
          cachedInvoice ??
          (await fetchPaymentInvoiceForVisit({
            invoiceId: visit.invoiceId,
            treatmentPlanId: visit.treatmentPlanId
          }));
        if (!invoice) return;

        paymentDialog.openDialog(invoice as InvoiceListItem);
      } catch (error) {
        toast.error(getErrorMessage(error));
      }
    },
    [paymentDialog, queryClient]
  );

  const handleDeleteVisit = useCallback(
    (visit: TodayVisit) => {
      if (!visit.id || !visit.patientId || visit.isReadOnly) {
        return;
      }
      if (
        !visitsTreatmentPlansPermissions.canDeleteVisitForDentist(
          visit.dentistId
        )
      ) {
        return;
      }
      setPendingDeleteVisits([visit]);
    },
    [visitsTreatmentPlansPermissions]
  );

  const closeDeleteVisitDialog = useCallback(() => {
    if (isDeleteConfirming) {
      return;
    }
    setPendingDeleteVisits([]);
  }, [isDeleteConfirming]);

  const confirmDeleteVisits = useCallback(() => {
    if (pendingDeleteVisits.length === 0 || isDeleteConfirming) {
      return;
    }

    const visitsToDelete = pendingDeleteVisits;
    setIsDeleteConfirming(true);

    void (async () => {
      try {
        const targets = visitsToDelete.flatMap((visit) => {
          if (!visit.id || !visit.patientId) {
            return [];
          }
          if (
            !visitsTreatmentPlansPermissions.canDeleteVisitForDentist(
              visit.dentistId
            )
          ) {
            return [];
          }

          return [
            {
              visitId: visit.id,
              patientId: visit.patientId
            }
          ];
        });

        const result = await executeBulkVisitDeletes(targets, (target) =>
          deleteVisit.mutateAsync(target)
        );
        showBulkVisitDeleteToasts(t, result);
        setPendingDeleteVisits([]);
      } finally {
        setIsDeleteConfirming(false);
      }
    })();
  }, [
    deleteVisit.mutateAsync,
    isDeleteConfirming,
    pendingDeleteVisits,
    t,
    visitsTreatmentPlansPermissions
  ]);

  const deleteVisitEvents = useMemo(
    () => pendingDeleteVisits.map(mapVisitToCalendarEvent),
    [pendingDeleteVisits]
  );

  const isLoading =
    !permissions.isPermissionsReady ||
    (allowedToFetchTodayVisits && todayVisitsQuery.isPending);

  return {
    visits,
    isLoading,
    isFetching: todayVisitsQuery.isFetching,
    isEmpty: visits.length === 0,
    canViewPatient:
      permissions.isPermissionsReady && visitsTreatmentPlansPermissions.canView,
    canUpdateVisit:
      permissions.isPermissionsReady &&
      visits.some((v) =>
        visitsTreatmentPlansPermissions.canMutateVisitForDentist(v.dentistId)
      ),
    canDeleteVisit:
      permissions.isPermissionsReady &&
      visits.some((v) =>
        visitsTreatmentPlansPermissions.canDeleteVisitForDentist(v.dentistId)
      ),
    canPayInvoice: permissions.isPermissionsReady,
    handleVisitClick,
    handleVisitHover,
    handleViewPatient,
    handlePatientArrivalChange,
    handlePayInvoice,
    handleDeleteVisit,
    deleteVisitDialog: {
      isOpen: pendingDeleteVisits.length > 0,
      isConfirming: isDeleteConfirming,
      events: deleteVisitEvents,
      closeDialog: closeDeleteVisitDialog,
      confirmDelete: confirmDeleteVisits
    }
  };
}
