import { useCallback, useEffect, useMemo, useState } from 'react';
import { invoiceFunctions } from '@/lib/convex/client-functions';
import { hooks as dashboardHooks } from '@/lib/convex/data/dashboard';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { getErrorMessage } from '@/lib/errors';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import {
  executeBulkVisitDeletes,
  showBulkVisitDeleteToasts
} from '@/utils/common/bulk-visit-delete';
import { isVisitPatientAttendanceToggleable } from '@/utils/common/visit-status';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';
import { getDashboardTodayVisitsQueryParams } from '@/utils/pages/_app/dashboard/get-dashboard-today-visits-reference-timestamp';
import {
  mapDashboardTodayRowToTodayVisit,
  mapTodayVisitToCalendarEvent,
  type TodayVisit
} from '@/utils/pages/_app/dashboard/today-visits-mapper';

export type { TodayVisit };

const TODAY_VISITS_TICK_MS = 60_000;

export type TodayVisitsSectionHook = ReturnType<typeof useTodayVisitsSection>;

export function useTodayVisitsSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const paymentDialog = usePaymentDialog();
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const allowedToFetchTodayVisits =
    permissions.isPermissionsReady && visitsTreatmentPlansPermissions.canView;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pendingDeleteVisits, setPendingDeleteVisits] = useState<TodayVisit[]>(
    []
  );
  const [isDeleteConfirming, setIsDeleteConfirming] = useState(false);

  const isEnabled = allowedToFetchTodayVisits;
  const timezoneOffsetMinutes = useMemo(
    () => new Date().getTimezoneOffset(),
    []
  );
  const todayVisitsQueryParams = useMemo(
    () => getDashboardTodayVisitsQueryParams(nowMs, timezoneOffsetMinutes),
    [nowMs, timezoneOffsetMinutes]
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, TODAY_VISITS_TICK_MS);

    return () => window.clearInterval(id);
  }, []);

  const todayVisitsQuery = dashboardHooks.useGetDashboardTodayVisits(
    todayVisitsQueryParams,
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
      mapDashboardTodayRowToTodayVisit(row, nowMs)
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
    liveTodayVisits,
    nowMs,
    permissions.dentistId,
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
    () => pendingDeleteVisits.map(mapTodayVisitToCalendarEvent),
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
