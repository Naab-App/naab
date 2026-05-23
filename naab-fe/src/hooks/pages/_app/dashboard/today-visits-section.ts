import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { invoiceFunctions } from '@/lib/convex/client-functions';
import {
  type DashboardTodayVisit,
  hooks as dashboardHooks
} from '@/lib/convex/data/dashboard';
import type {
  InvoiceListItem,
  InvoiceStatus
} from '@/lib/convex/data/invoices';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import type { VisitStatus } from '@/lib/convex/data/visits';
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

function toIso(ms: number | null | undefined): string | null {
  if (ms == null || Number.isNaN(ms)) {
    return null;
  }

  return new Date(ms).toISOString();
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

export interface TodayVisitRaw {
  status: VisitStatus;
  patientArrived: boolean;
  patientArrivedAt: string | null;
  lateByMinutes: number | null;
}

function mapDashboardRowToTodayVisit(
  row: DashboardTodayVisit,
  nowMs: number
): TodayVisit {
  const scheduledAt = toIso(row.scheduledAt);
  const endTimeIso = toIso(row.endTime);
  const patientArrived = row.patientArrived ?? row.patientArrivedAt !== null;
  const startTime = scheduledAt
    ? parseISO(scheduledAt)
    : new Date(row.scheduledAt);
  const endTime = endTimeIso
    ? parseISO(endTimeIso)
    : addMinutes(startTime, FALLBACK_VISIT_END_DURATION_MINUTES);
  const endDate = endTimeIso ? new Date(endTimeIso) : null;
  const lateByMinutes = computeVisitLateByMinutes(
    row.status,
    startTime,
    patientArrived,
    new Date(nowMs),
    endDate
  );
  const invoiceStatus =
    (row.invoiceStatus as InvoiceStatus | null | undefined) ?? null;

  return {
    id: row.id,
    patientId: row.patientId,
    dentistId: row.dentistId,
    patientName: row.patientName,
    dentistName: row.dentistName,
    startTime,
    endTime,
    treatment: row.notes ?? '',
    status: row.status as VisitStatus,
    treatmentPlanId: row.treatmentPlanId ?? null,
    invoiceId: row.invoiceId,
    invoiceStatus,
    isReadOnly: false,
    raw: {
      status: row.status as VisitStatus,
      patientArrived,
      patientArrivedAt: toIso(row.patientArrivedAt),
      lateByMinutes
    }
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
  raw: TodayVisitRaw;
}

function mapVisitToCalendarEvent(visit: TodayVisit): CalendarEvent {
  const { raw } = visit;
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
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const canFetchTodayVisits =
    permissions.isPermissionsReady && visitsTreatmentPlansPermissions.canView;
  const [clockMs, setClockMs] = useState(() => Date.now());
  const [pendingDeleteVisits, setPendingDeleteVisits] = useState<TodayVisit[]>(
    []
  );
  const [isDeleteConfirming, setIsDeleteConfirming] = useState(false);
  const timezoneOffsetMinutes = useMemo(
    () => new Date().getTimezoneOffset(),
    []
  );
  const [referenceTimestamp, setReferenceTimestamp] = useState(() =>
    getTodayVisitsReferenceTimestampMs(Date.now(), timezoneOffsetMinutes)
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      const nowMs = Date.now();
      setClockMs(nowMs);
      const next = getTodayVisitsReferenceTimestampMs(
        nowMs,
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
    { enabled: canFetchTodayVisits }
  );

  const updateVisit = visitsHooks.useUpdateVisit({
    onError: (error) => {
      toast.error(getErrorMessage(error));
    }
  });

  const deleteVisit = visitsHooks.useDeleteVisit();

  const visits = useMemo(() => {
    const rows = todayVisitsQuery.data;
    if (!rows) {
      return [];
    }

    const ownScopeOnly =
      visitsTreatmentPlansPermissions.canViewOwnScope &&
      !visitsTreatmentPlansPermissions.canViewAllScope &&
      permissions.dentistId;

    return rows
      .map((row) => mapDashboardRowToTodayVisit(row, clockMs))
      .filter(
        (visit) =>
          !ownScopeOnly || visit.dentistId === permissions.dentistId
      )
      .map((visit) => ({
        ...visit,
        isReadOnly:
          !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
            visit.dentistId
          )
      }))
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }, [
    clockMs,
    permissions.dentistId,
    todayVisitsQuery.data,
    visitsTreatmentPlansPermissions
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
      if (!visit.invoiceId) return;
      if (isOptimisticInvoiceId(visit.invoiceId)) return;
      if (visit.invoiceStatus === 'paid') {
        return;
      }

      try {
        const invoice = await invoiceFunctions.getInvoice(visit.invoiceId);
        paymentDialog.openDialog(invoice as InvoiceListItem);
      } catch (error) {
        toast.error(getErrorMessage(error));
      }
    },
    [paymentDialog]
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
        const targets = visitsToDelete.map((visit) => ({
          visitId: visit.id,
          patientId: visit.patientId
        }));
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
    t
  ]);

  const deleteVisitEvents = useMemo(
    () => pendingDeleteVisits.map(mapVisitToCalendarEvent),
    [pendingDeleteVisits]
  );

  const isLoading =
    !permissions.isPermissionsReady ||
    (canFetchTodayVisits && todayVisitsQuery.isPending);

  return {
    visits,
    isLoading,
    isEmpty: visits.length === 0,
    canViewPatient:
      permissions.isPermissionsReady && visitsTreatmentPlansPermissions.canView,
    canUpdateVisit:
      permissions.isPermissionsReady &&
      visits.some((visit) =>
        visitsTreatmentPlansPermissions.canMutateVisitForDentist(visit.dentistId)
      ),
    canDeleteVisit:
      permissions.isPermissionsReady &&
      visits.some((visit) =>
        visitsTreatmentPlansPermissions.canDeleteVisitForDentist(visit.dentistId)
      ),
    canPayInvoice: permissions.isPermissionsReady,
    handleVisitClick,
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
