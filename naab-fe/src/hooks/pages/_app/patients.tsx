import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { isOptimisticPatientId } from '@/lib/convex/data/patients/optimistics';
import type { PatientListResponse } from '@/lib/convex/data/patients/types';
import type { PatientGender } from '@naab/shared/clinical';
import {
  ChatCircleDotsIcon,
  FileArrowUpIcon,
  PencilSimpleIcon,
  PlusIcon,
  StethoscopeIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CopyableText } from '@/components/common/copyable-text';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { useUploadAttachmentsDialog } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { useUploadAttachmentsDialogUi } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog-ui';
import { usePatientDetailPreload } from '@/hooks/pages/_app/patients/patient-detail-preload';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { useSendSmsDialog } from '@/stores/dialogs/selectors';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';
import {
  type PatientActivityFilter,
  getPatientActivityFilter,
  getPatientActivityReferenceTimestampMs
} from '@/utils/common/patient-activity-filter';

interface Patient {
  id: string;
  customId: string | null;
  name: string;
  familyId: string | null;
  family: string | null | undefined;
  phone: string | null;
  email: string | null;
  address: string | null;
  registered: string;
  totalPaid: number;
  totalUnpaid: number;
  totalAmount: number;
  activityFilter: PatientActivityFilter;
  gender: PatientGender | null;
  dateOfBirth: string | null;
  visitCount: number;
  lastVisitAt: string | null;
  avatar: string | null;
  allergyIds: string[];
  primaryDentistId: string | null;
  isOptimistic: boolean;
}

interface PatientsPropsHook {
  patientsData: PatientListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: PatientActivityFilter;
  onTabFilterChange: (value: PatientActivityFilter) => void;
  columns: ColumnDef<Patient>[];
}

type ListPatient = PatientListResponse['data'][number];

function mapPatientFromListItem(
  patient: ListPatient,
  referenceTimestamp: number
): Patient {
  return {
    id: patient.id,
    customId: patient.customId,
    name: patient.fullName,
    familyId: patient.familyId ?? null,
    family: patient.family?.name,
    phone: patient.phone,
    email: patient.email,
    address: patient.address,
    registered: patient.createdAt,
    totalPaid: patient.totalPaid,
    totalUnpaid: patient.totalUnpaid,
    totalAmount: patient.totalPaid + patient.totalUnpaid,
    activityFilter: getPatientActivityFilter({
      visitCount: patient.visitCount,
      lastVisitAt: patient.lastVisitAt,
      referenceTimestamp
    }),
    gender: patient.gender,
    dateOfBirth: patient.dateOfBirth,
    visitCount: patient.visitCount,
    lastVisitAt: patient.lastVisitAt,
    avatar: patient.photoUrl,
    allergyIds: patient.allergies.map((allergy) => allergy.allergyId),
    primaryDentistId: patient.primaryDentistId ?? null,
    isOptimistic: isOptimisticPatientId(patient.id)
  };
}

function renderPatientAmountCell(className: string) {
  return (info: { getValue: () => number | null | undefined }) => {
    const value = parseNumeric(info.getValue());

    return (
      <span dir="ltr" className={className}>
        {formatCurrency(value)}
      </span>
    );
  };
}

export function buildPatientsColumns(t: TFunction): ColumnDef<Patient>[] {
  return [
    {
      accessorKey: 'name',
      header: t('patients.columns.name'),
      meta: { filterFieldId: 'fullName' },
      cell: (info) => {
        const patient = info.row.original;

        return (
          <div className="flex items-center gap-3">
            <UserAvatar
              name={patient.name}
              imageUrl={patient.avatar}
              size="md"
            />
            <TruncateText className="font-medium text-text-primary">
              {patient.name}
            </TruncateText>
          </div>
        );
      }
    },
    {
      accessorKey: 'family',
      header: t('patients.columns.family'),
      meta: { filterable: false },
      cell: (info) => {
        const familyName = info.getValue<string | null | undefined>();

        return (
          <TruncateText className="text-text-primary">
            {familyName?.trim() ? familyName : '-'}
          </TruncateText>
        );
      }
    },
    {
      accessorKey: 'phone',
      header: t('patients.columns.phone'),
      cell: (info) => {
        const phone = info.getValue<string | null | undefined>();
        if (!phone?.trim()) {
          return <span className="text-text-primary">-</span>;
        }

        return (
          <CopyableText
            value={formatIsraelPalestinePhoneForLocalListDisplay(phone)}
            textClassName="text-text-primary"
          />
        );
      }
    },
    {
      accessorKey: 'totalAmount',
      header: t('patients.columns.totalAmount'),
      meta: {
        align: 'center',
        filterFieldId: 'totalInvoiced',
        filterType: 'number'
      },
      cell: renderPatientAmountCell('font-medium text-text-primary')
    },
    {
      accessorKey: 'totalPaid',
      header: t('patients.columns.totalPaid'),
      meta: { align: 'center', filterType: 'number' },
      cell: renderPatientAmountCell('text-success font-medium')
    },
    {
      accessorKey: 'totalUnpaid',
      header: t('patients.columns.totalUnpaid'),
      meta: { align: 'center', filterType: 'number' },
      cell: (info) => {
        const value = parseNumeric(info.getValue<number | null | undefined>());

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
    },
    {
      id: 'actions',
      header: '',
      meta: { align: 'center', filterable: false }
    } as ColumnDef<Patient>
  ];
}

export function usePatients(props: PatientsPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const patientDetailPreload = usePatientDetailPreload();
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const canCreatePatients =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENTS_CREATE);
  const canUploadAttachments =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const canManageFamilyMembers =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_MANAGE_MEMBERS);
  const addToFamilyPermissionToastShownRef = useRef(false);
  const [activityReferenceTimestamp] = useState(
    getPatientActivityReferenceTimestampMs
  );
  const [dialogPatient, setDialogPatient] = useState<Patient | null>(null);
  const [addToFamilyPatient, setAddToFamilyPatient] =
    useState<Patient | null>(null);
  const [uploadDialogPatient, setUploadDialogPatient] =
    useState<Patient | null>(null);
  const sendSmsDialog = useSendSmsDialog();
  const setPendingAddVisit = usePendingAddVisitStore(
    (state) => state.setPending
  );
  const patientDialog = usePatientDialog({
    patient: dialogPatient
      ? {
          patientId: dialogPatient.id,
          patientName: dialogPatient.name,
          patientPhone: dialogPatient.phone,
          patientGender: dialogPatient.gender,
          patientDateOfBirth: dialogPatient.dateOfBirth,
          currentAllergyIds: dialogPatient.allergyIds
        }
      : null,
    onSuccess: () => {
      setDialogPatient(null);
    }
  });
  const uploadAttachmentsDialog = useUploadAttachmentsDialog({
    patientId: uploadDialogPatient?.id ?? '',
    isOpen: !!uploadDialogPatient,
    setOpen: useCallback((open: boolean) => {
      if (!open) {
        setUploadDialogPatient(null);
      }
    }, []),
    canUpload: canUploadAttachments
  });
  const uploadAttachmentsDialogUi = useUploadAttachmentsDialogUi({
    uploadAttachmentsDialog
  });
  const patientsDataItems = props.patientsData.data;
  const data = useMemo(
    () =>
      patientsDataItems?.map((patient) =>
        mapPatientFromListItem(patient, activityReferenceTimestamp)
      ) ?? [],
    [activityReferenceTimestamp, patientsDataItems]
  );
  const handleEdit = useCallback((patient: Patient) => {
    setDialogPatient(patient);
    patientDialog.openDialog();
  }, [patientDialog.openDialog]);
  const handleAddVisit = useCallback(
    (patient: Patient) => {
      setPendingAddVisit(patient.id);
      navigate({
        to: '/patients/$patientId',
        params: { patientId: patient.id },
        search: (prev) => ({ ...prev, tab: 'teeth-diagram' })
      });
    },
    [navigate, setPendingAddVisit]
  );
  const handleUploadFiles = useCallback((patient: Patient) => {
    setUploadDialogPatient(patient);
  }, []);
  const handleOpenSendSmsDialog = useCallback(
    (patient: Patient) => {
      const patientPhoneRaw = patient.phone?.trim() ?? '';

      sendSmsDialog.open({
        patientId: patient.id,
        patientName: patient.name,
        patientPhone: patientPhoneRaw
          ? formatIsraelPalestinePhoneForLocalListDisplay(patientPhoneRaw)
          : '',
        patientPhoneRaw,
        defaultMessage: undefined
      });
    },
    [sendSmsDialog]
  );
  const handleOpenAddToFamilyDialog = useCallback((patient: Patient) => {
    setAddToFamilyPatient(patient);
  }, []);
  const handleCloseAddToFamilyDialog = useCallback(() => {
    setAddToFamilyPatient(null);
  }, []);

  useEffect(() => {
    if (!addToFamilyPatient) {
      addToFamilyPermissionToastShownRef.current = false;

      return;
    }
    if (!permissions.isPermissionsReady || canManageFamilyMembers) {
      if (canManageFamilyMembers) {
        addToFamilyPermissionToastShownRef.current = false;
      }

      return;
    }

    handleCloseAddToFamilyDialog();
    if (!addToFamilyPermissionToastShownRef.current) {
      addToFamilyPermissionToastShownRef.current = true;
      toast.error(t('families.dialog.permissionLostToast'));
    }
  }, [
    addToFamilyPatient,
    canManageFamilyMembers,
    handleCloseAddToFamilyDialog,
    permissions.isPermissionsReady,
    t
  ]);

  const tabs = useMemo<DataTableTabsConfig<Patient>>(
    () => ({
      field: 'activityFilter',
      tabs: [
        {
          label: t('patients.tabs.recentlyVisited'),
          value: 'recently_visited'
        },
        { label: t('patients.tabs.idle'), value: 'idle' },
        { label: t('patients.tabs.noVisits'), value: 'no_visits' }
      ]
    }),
    [t]
  );
  const openAddDialog = useCallback(() => {
    if (permissions.isPermissionsReady && !canCreatePatients) {
      toast.error(t('errors.permissionDenied'));

      return;
    }

    setDialogPatient(null);
    patientDialog.openDialog();
  }, [
    canCreatePatients,
    patientDialog.openDialog,
    permissions.isPermissionsReady,
    t
  ]);
  const action = useMemo<DataTableAction>(
    () => ({
      label: t('patients.action.addPatient'),
      icon: PlusIcon,
      onClick: openAddDialog
    }),
    [openAddDialog, t]
  );
  const labels = useMemo(
    () => ({
      allTabLabel: t('patients.tabs.all'),
      entriesKey: 'patients.labels.entries',
      documentsKey: 'patients.labels.documents',
      entriesIcon: StethoscopeIcon,
      emptyTitle: t('patients.labels.emptyMessage'),
      emptyDescription: t('patients.labels.emptyDescription'),
      emptyIcon: StethoscopeIcon,
      searchPlaceholder: t('common.dataTable.searchPlaceholders.patients')
    }),
    [t]
  );
  const rowActions = useMemo<DataTableRowActionsConfig<Patient>>(
    () => ({
      mode: 'menu',
      menuWidthClassName: 'w-52',
      enableRowContextMenu: true,
      getActions: (patient) => {
        if (patient.isOptimistic) {
          return [];
        }

        const preferredDentistId =
          patient.primaryDentistId ?? permissions.dentistId ?? null;
        const canRowAddVisit =
          permissions.isPermissionsReady &&
          visitsTreatmentPlansPermissions.canView &&
          !!preferredDentistId &&
          visitsTreatmentPlansPermissions.canCreateEditForDentist(
            preferredDentistId
          );
        const actions: DataTableRowAction<Patient>[] = [
          {
            key: 'edit',
            label: t('patientDetail.edit'),
            icon: PencilSimpleIcon,
            permission: { permission: PERMISSIONS.PATIENTS_UPDATE },
            onClick: handleEdit
          }
        ];

        if (canRowAddVisit) {
          actions.push({
            key: 'add-visit',
            label: t('patientDetail.addVisitAction'),
            icon: PlusIcon,
            onClick: handleAddVisit
          });
        }

        actions.push(
          {
            key: 'upload-files',
            label: t('patientDetail.uploadFilesAction'),
            icon: FileArrowUpIcon,
            permission: { permission: PERMISSIONS.UPLOADS_CREATE },
            onClick: handleUploadFiles
          },
          {
            key: 'family',
            label: patient.familyId
              ? t('families.dialog.editTitle')
              : t('families.action.addToFamily'),
            icon: UsersFourIcon,
            permission: { permission: PERMISSIONS.FAMILIES_MANAGE_MEMBERS },
            onClick: handleOpenAddToFamilyDialog
          }
        );

        if (patient.phone?.trim()) {
          actions.push({
            key: 'send-sms',
            label: t('patientDetail.smsAction'),
            icon: ChatCircleDotsIcon,
            onClick: handleOpenSendSmsDialog
          });
        }

        return actions;
      }
    }),
    [
      handleAddVisit,
      handleEdit,
      handleOpenAddToFamilyDialog,
      handleOpenSendSmsDialog,
      handleUploadFiles,
      permissions.dentistId,
      permissions.isPermissionsReady,
      t,
      visitsTreatmentPlansPermissions
    ]
  );
  const handleRowClick = useCallback(
    (patient: Patient) => {
      if (patient.isOptimistic) {
        return;
      }

      navigate({
        to: '/patients/$patientId',
        params: { patientId: patient.id }
      });
    },
    [navigate]
  );
  const handleRowHover = useCallback(
    (patient: Patient) => {
      if (!patient.isOptimistic) {
        patientDetailPreload(patient.id);
      }
    },
    [patientDetailPreload]
  );

  return {
    columns: props.columns,
    data,
    tabs,
    action,
    rowActions,
    labels,
    patientDialog,
    addToFamilyDialog: {
      patient: addToFamilyPatient,
      isOpen: !!addToFamilyPatient,
      closeDialog: handleCloseAddToFamilyDialog
    },
    uploadAttachmentsDialogUi,
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    tabFilter: props.tabFilter,
    handleTabFilterChange: props.onTabFilterChange,
    handleRowClick,
    handleRowHover
  };
}
