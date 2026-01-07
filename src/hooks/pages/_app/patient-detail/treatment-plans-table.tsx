import { StethoscopeIcon } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import type { DataTableAction } from '@/@types/common/data-table';
import { api } from '@/api';
import { appointmentsListQueryOptions } from '@/api/appointments';
import type { TreatmentPlanListResponse } from '@/api/treatment-plans/types';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { formatDate } from '@/utils/common';

type TreatmentPlanItem = TreatmentPlanListResponse['data'][number];

export interface TreatmentPlanRow {
  id: string;
  title: string;
  description: string | null;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  estimatedCost: number;
  totalPaid: number;
  balance: number;
  dentistName: string;
  createdAt: string;
  raw: TreatmentPlanItem;
}

export type TreatmentPlansTableHook = ReturnType<typeof useTreatmentPlansTable>;

interface UseTreatmentPlansTableProps {
  patientDetail: PatientDetailHook;
  onOpenDialog: (treatmentPlan?: TreatmentPlanRow) => void;
}

function formatCurrency(amount: number): string {
  return '₪' + amount.toLocaleString();
}

export function useTreatmentPlansTable(props: UseTreatmentPlansTableProps) {
  const { t, i18n } = useTranslation();
  const patientId = props.patientDetail.patientId;

  const treatmentPlansQuery = api.treatmentPlans.useGetTreatmentPlans(
    { patientId, include: 'procedures' },
    { enabled: !!patientId }
  );

  // Always prefetch appointments for the patient - required before opening dialog
  const appointmentsQuery = useQuery({
    ...appointmentsListQueryOptions({ patientId, limit: 100 }),
    enabled: !!patientId
  });

  const isAppointmentsReady =
    appointmentsQuery.isSuccess || appointmentsQuery.isError;

  const treatmentPlansData = treatmentPlansQuery.data?.data;
  const unknownDentistLabel = t('patientDetail.treatmentPlansTable.unknownDentist');
  const data: TreatmentPlanRow[] = useMemo(() => {
    if (!treatmentPlansData) {
      return [];
    }
    return treatmentPlansData.map((tp) => ({
      id: tp.id,
      title: tp.title,
      description: tp.description ?? null,
      status: tp.status,
      estimatedCost: tp.estimatedCost,
      totalPaid: tp.totalPaid,
      balance: tp.estimatedCost - tp.totalPaid,
      dentistName: tp.dentist?.user?.name ?? unknownDentistLabel,
      createdAt: tp.createdAt,
      raw: tp
    }));
  }, [treatmentPlansData, unknownDentistLabel]);

  const getStatusLabel = useCallback(
    (status: TreatmentPlanRow['status']) => {
      const statusLabels: Record<TreatmentPlanRow['status'], string> = {
        pending: t('patientDetail.treatmentPlansTable.status.pending'),
        in_progress: t('patientDetail.treatmentPlansTable.status.inProgress'),
        completed: t('patientDetail.treatmentPlansTable.status.completed'),
        cancelled: t('patientDetail.treatmentPlansTable.status.cancelled')
      };
      return statusLabels[status];
    },
    [t]
  );

  const getStatusVariant = (status: TreatmentPlanRow['status']) => {
    const variants: Record<TreatmentPlanRow['status'], string> = {
      pending: 'bg-warning/10 text-warning',
      in_progress: 'bg-primary/10 text-primary',
      completed: 'bg-success/10 text-success',
      cancelled: 'bg-error/10 text-error'
    };
    return variants[status];
  };

  const columns: ColumnDef<TreatmentPlanRow>[] = useMemo(
    () => [
      {
        accessorKey: 'title',
        header: t('patientDetail.treatmentPlansTable.columns.title'),
        cell: (info) => (
          <span className="font-medium text-text-primary">
            {info.getValue<string>()}
          </span>
        )
      },
      {
        accessorKey: 'dentistName',
        header: t('patientDetail.treatmentPlansTable.columns.dentist'),
        cell: (info) => (
          <span className="text-text-primary">{info.getValue<string>()}</span>
        )
      },
      {
        accessorKey: 'status',
        header: t('patientDetail.treatmentPlansTable.columns.status'),
        cell: (info) => {
          const status = info.getValue<TreatmentPlanRow['status']>();
          return (
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusVariant(status)}`}
            >
              {getStatusLabel(status)}
            </span>
          );
        }
      },
      {
        accessorKey: 'estimatedCost',
        header: t('patientDetail.treatmentPlansTable.columns.estimatedCost'),
        meta: { align: 'center' },
        cell: (info) => (
          <span className="text-text-primary font-medium">
            {formatCurrency(info.getValue<number>())}
          </span>
        )
      },
      {
        accessorKey: 'balance',
        header: t('patientDetail.treatmentPlansTable.columns.balance'),
        meta: { align: 'center' },
        cell: (info) => {
          const value = info.getValue<number>();
          return (
            <span
              className={
                value > 0 ? 'text-error font-medium' : 'text-success font-medium'
              }
            >
              {formatCurrency(value)}
            </span>
          );
        }
      },
      {
        accessorKey: 'createdAt',
        header: t('patientDetail.treatmentPlansTable.columns.createdAt'),
        cell: (info) => (
          <span className="text-text-secondary">
            {formatDate(i18n.language, info.getValue<string>())}
          </span>
        )
      }
    ],
    [t, i18n.language, getStatusLabel]
  );

  const openDialogIfReady = useCallback(
    (row?: TreatmentPlanRow) => {
      if (!isAppointmentsReady) {
        toast.info(t('patientDetail.treatmentPlansTable.loadingAppointments'), {
          duration: 2000
        });
        return;
      }
      props.onOpenDialog(row);
    },
    [isAppointmentsReady, props, t]
  );

  const action: DataTableAction = {
    label: t('patientDetail.treatmentPlansTable.action.add'),
    onClick: () => openDialogIfReady()
  };

  const labels = {
    entriesLabel: t('patientDetail.treatmentPlansTable.labels.entries'),
    previousLabel: t('patientDetail.treatmentPlansTable.labels.previous'),
    nextLabel: t('patientDetail.treatmentPlansTable.labels.next'),
    documentsLabel: t('patientDetail.treatmentPlansTable.labels.documents'),
    documentsSingularLabel: t('patientDetail.treatmentPlansTable.labels.documentsSingular'),
    emptyTitle: t('patientDetail.treatmentPlansTable.labels.emptyMessage'),
    emptyDescription: t('patientDetail.treatmentPlansTable.labels.emptyDescription'),
    emptyIcon: StethoscopeIcon
  };

  const handleRowClick = useCallback(
    (row: TreatmentPlanRow) => {
      openDialogIfReady(row);
    },
    [openDialogIfReady]
  );

  return {
    columns,
    data,
    action,
    labels,
    handleRowClick,
    isLoading: treatmentPlansQuery.isLoading,
    isError: treatmentPlansQuery.isError,
    isAppointmentsReady
  };
}
