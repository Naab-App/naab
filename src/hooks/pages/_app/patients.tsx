import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { PatientListResponse } from '@/api/patients';
import { useNavigate } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { StethoscopeIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useAddPatientDialog } from './patients/add-patient-dialog';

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

const AVATAR_COLORS = [
  'bg-blue-300',
  'bg-blue-400',
  'bg-blue-500',
  'bg-blue-600',
  'bg-blue-700',
  'bg-sky-300',
  'bg-sky-400',
  'bg-sky-500',
  'bg-sky-600',
  'bg-cyan-500'
];

function getInitials(name: string): string {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`;
  }
  return name.substring(0, 2);
}

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return format(date, 'd MMM yyyy', { locale: ar });
}

function formatCurrency(amount: number): string {
  return '₪' + amount.toLocaleString();
}

interface UsePatientsParams {
  patientsData: PatientListResponse;
}

export type PatientsHook = ReturnType<typeof usePatients>;

export function usePatients(params: UsePatientsParams) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const addPatientDialog = useAddPatientDialog();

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
        lastTreatment: p.notes ?? '',
        totalPaid: 0,
        totalUnpaid: 0,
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
        const initials = getInitials(patient.name);
        const avatarColor = getAvatarColor(patient.name);
        return (
          <div className="flex items-center gap-3">
            {patient.avatar ? (
              <img
                src={patient.avatar}
                alt={patient.name}
                className="size-10 rounded-full object-cover"
              />
            ) : (
              <div
                className={`size-10 rounded-full flex items-center justify-center text-white text-sm font-medium ${avatarColor}`}
              >
                {initials}
              </div>
            )}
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
      cell: (info) => (
        <span className="text-text-primary">{info.getValue<string>()}</span>
      )
    },
    {
      accessorKey: 'lastVisit',
      header: t('patients.columns.lastVisit'),
      cell: (info) => (
        <span className="text-text-primary">
          {formatDate(info.getValue<string>())}
        </span>
      )
    },
    {
      accessorKey: 'lastTreatment',
      header: t('patients.columns.lastTreatment'),
      cell: (info) => (
        <span className="text-text-primary">{info.getValue<string>()}</span>
      )
    },
    {
      accessorKey: 'totalPaid',
      header: t('patients.columns.totalPaid'),
      cell: (info) => (
        <span className="text-success font-medium">
          {formatCurrency(info.getValue<number>())}
        </span>
      )
    },
    {
      accessorKey: 'totalUnpaid',
      header: t('patients.columns.totalUnpaid'),
      cell: (info) => {
        const value = info.getValue<number>();
        return (
          <span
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

  const action: DataTableAction = {
    label: t('patients.action.addPatient'),
    onClick: addPatientDialog.openDialog
  };

  const labels = {
    allTabLabel: t('patients.tabs.all'),
    entriesLabel: t('patients.labels.entries'),
    entriesIcon: StethoscopeIcon,
    previousLabel: t('patients.labels.previous'),
    nextLabel: t('patients.labels.next'),
    documentsLabel: t('patients.labels.documents'),
    documentsSingularLabel: t('patients.labels.documentsSingular'),
    emptyTitle: t('patients.labels.emptyMessage'),
    emptyDescription: t('patients.labels.emptyDescription'),
    emptyIcon: StethoscopeIcon
  };

  const handleRowClick = (patient: Patient) => {
    navigate({ to: '/patients/$patientId', params: { patientId: patient.id } });
  };

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    addPatientDialog,
    handleRowClick
  };
}
