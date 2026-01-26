import { useEffect } from 'react';

import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { PatientListResponse } from '@/api/patients';
import { patientDetailQueryOptions } from '@/api/patients';
import { StethoscopeIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouter, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import { useAddPatientDialog } from './patients/add-patient-dialog';
import { CopyableText } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { PERMISSIONS } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { formatCurrency, formatDate } from '@/utils/common';

export type PatientStatus = 'active' | 'inactive';

export interface Patient {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  registered: string;
  lastVisit: string;
  lastTreatment: string;
  totalPaid: number;
  totalUnpaid: number;
  status: PatientStatus;
  avatar?: string;
}

const DEFAULT_TAB_FILTER = 'all';

interface UsePatientsParams {
  patientsData: PatientListResponse;
  onSearchChange?: (value: string) => void;
}

export type PatientsHook = ReturnType<typeof usePatients>;

export function usePatients(params: UsePatientsParams) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { tab } = useSearch({ from: '/_app/patients' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;

  const addPatientDialog = useAddPatientDialog();
  const patientLimit = useSubscriptionLimit('patients');
  const { hasPermission, role } = usePermissions();
  const canCreatePatient = hasPermission(PERMISSIONS.PATIENTS_CREATE);
  const isDentist = role === 'dentist';

  const data: Patient[] =
    params.patientsData.data?.map((p) => {
      const name = `${p.firstName} ${p.lastName}`.trim();
      const address = p.address ?? '';
      const createdAt = p.createdAt;
      const updatedAt = p.updatedAt;

      return {
        id: p.customId ?? p.id,
        name,
        phone: p.phone ?? '',
        email: p.email ?? '',
        address,
        registered: createdAt,
        lastVisit: updatedAt ?? createdAt,
        lastTreatment: p.lastTreatmentTitle ?? '',
        totalPaid: p.totalPaid ?? 0,
        totalUnpaid: p.totalUnpaid ?? 0,
        status: 'active',
        avatar: p.photoUrl ?? undefined
      };
    }) ?? [];

  const columns: ColumnDef<Patient>[] = [
    {
      accessorKey: 'name',
      header: t('patients.columns.name'),
      cell: (info) => {
        const patient = info.row.original;
        return (
          <div className="flex items-center gap-3">
            <UserAvatar
              name={patient.name}
              imageUrl={patient.avatar}
              size="md"
            />
            <span className="font-medium text-text-primary">
              {patient.name}
            </span>
          </div>
        );
      }
    },
    {
      accessorKey: 'phone',
      header: t('patients.columns.phone'),
      cell: (info) => {
        const phone = info.getValue<string>();
        if (!phone) {
          return <span className="text-text-primary">-</span>;
        }
        return <CopyableText value={phone} textClassName="text-text-primary" />;
      }
    },
    {
      accessorKey: 'lastVisit',
      header: t('patients.columns.lastVisit'),
      cell: (info) => (
        <span className="text-text-primary">
          {formatDate(i18n.language, info.getValue<string>())}
        </span>
      )
    },
    {
      accessorKey: 'lastTreatment',
      header: t('patients.columns.lastTreatment'),
      cell: (info) => (
        <span className="text-text-primary">
          {info.getValue<string>() || '-'}
        </span>
      )
    },
    {
      accessorKey: 'totalPaid',
      header: t('patients.columns.totalPaid'),
      meta: { align: 'center' },
      cell: (info) => (
        <span dir="ltr" className="text-success font-medium">
          {formatCurrency(info.getValue<number>())}
        </span>
      )
    },
    {
      accessorKey: 'totalUnpaid',
      header: t('patients.columns.totalUnpaid'),
      meta: { align: 'center' },
      cell: (info) => {
        const value = info.getValue<number>();
        return (
          <span
            dir="ltr"
            className={
              value > 0 ? 'text-error font-medium' : 'text-text-primary'
            }
          >
            {formatCurrency(value)}
          </span>
        );
      }
    }
  ];

  const tabs: DataTableTabsConfig<Patient> = {
    field: 'status',
    tabs: [
      { label: t('patients.tabs.active'), value: 'active' },
      { label: t('patients.tabs.inactive'), value: 'inactive' }
    ]
  };

  const action: DataTableAction | null =
    canCreatePatient && !isDentist
      ? {
          label: t('patients.action.addPatient'),
          onClick: addPatientDialog.openDialog,
          disabled: !patientLimit.allowed,
          disabledReason: patientLimit.message ?? undefined
        }
      : null;

  const labels = {
    allTabLabel: t('patients.tabs.all'),
    entriesLabel: t('patients.labels.entries'),
    entriesIcon: StethoscopeIcon,
    previousLabel: t('patients.labels.previous'),
    nextLabel: t('patients.labels.next'),
    emptyTitle: t('patients.labels.emptyMessage'),
    emptyDescription: t('patients.labels.emptyDescription'),
    emptyIcon: StethoscopeIcon
  };

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/patients',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = (value: 'all' | 'active' | 'inactive') => {
    navigate({ to: '/patients', search: (prev) => ({ ...prev, tab: value }) });
  };

  const handleRowClick = (patient: Patient) => {
    navigate({ to: '/patients/$patientId', params: { patientId: patient.id } });
  };

  const handleRowHover = (patient: Patient) => {
    queryClient.prefetchQuery(patientDetailQueryOptions(patient.id));
    router.preloadRoute({
      to: '/patients/$patientId',
      params: { patientId: patient.id }
    });
  };

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    addPatientDialog,
    tabFilter,
    handleTabFilterChange,
    handleRowClick,
    handleRowHover,
    onSearchChange: params.onSearchChange
  };
}
