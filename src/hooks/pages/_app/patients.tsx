import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type {
  CreatePatientResponse,
  PatientListResponse
} from '@/lib/convex/data/patients/types';
import {
  ChatCircleDotsIcon,
  FileArrowUpIcon,
  PencilSimpleIcon,
  PlusIcon,
  QrCodeIcon,
  StethoscopeIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CopyableText } from '@/components/common/copyable-text/copyable-text';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { prefetchImageSrc } from '@/hooks/common/cached-image-src';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { useUploadAttachmentsDialog } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { useUploadAttachmentsDialogUi } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog-ui';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { useSendSmsDialog } from '@/stores/dialogs/selectors';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';
import {
  DEFAULT_PATIENT_ACTIVITY_FILTER,
  type PatientActivityFilter,
  getPatientActivityFilter,
  getPatientActivityReferenceTimestampMs
} from '@/utils/common/patient-activity-filter';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';
import { getPatientQrCodeUrl } from '@/utils/pages/patient-qr-code';
import { shouldShowPatientCreatedHiddenByFiltersToast } from '@/utils/pages/patients-filter-visibility';

export interface Patient {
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
  isActive: boolean;
  activityFilter: PatientActivityFilter;
  gender: 'male' | 'female' | 'other' | null;
  dateOfBirth: string | null;
  visitCount: number;
  lastVisitAt: string | null;
  avatar: string | null;
  allergyIds: string[];
  linkCode: string | null;
  linkToken: string | null;
  primaryDentistId: string | null;
}

interface PatientsPropsHook {
  patientsData: PatientListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: PatientActivityFilter;
  onTabFilterChange: (value: PatientActivityFilter) => void;
  advancedFilters: AdvancedFiltersResultHook;
}

export type PatientsHook = ReturnType<typeof usePatients>;

export function usePatients(props: PatientsPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const permissions = usePermissions();
  const clinical = useVisitsTreatmentPlansPermissions();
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
  const [qrDialogPatient, setQrDialogPatient] = useState<Patient | null>(null);
  const [addToFamilyPatient, setAddToFamilyPatient] = useState<Patient | null>(
    null
  );
  const [uploadDialogPatient, setUploadDialogPatient] =
    useState<Patient | null>(null);
  const [addToFamilyOpenNonce, setAddToFamilyOpenNonce] = useState(0);
  const prefetchedQrTokensRef = useRef<Set<string>>(new Set());
  const sendSmsDialog = useSendSmsDialog();
  const setPendingAddVisit = usePendingAddVisitStore(
    (state) => state.setPending
  );
  const handleShowAllPatients = useCallback(() => {
    props.onTabFilterChange(DEFAULT_PATIENT_ACTIVITY_FILTER);
    props.advancedFilters.clearAll();
  }, [props.advancedFilters, props.onTabFilterChange]);
  const handleCreateSuccess = useCallback(
    (createdPatient: CreatePatientResponse) => {
      if (
        !shouldShowPatientCreatedHiddenByFiltersToast({
          patient: createdPatient,
          tabFilter: props.tabFilter,
          referenceTimestamp: activityReferenceTimestamp,
          advancedFilters: props.advancedFilters
        })
      ) {
        return;
      }

      toast.info(t('patients.toasts.createdHiddenByFilters'), {
        description: t('patients.toasts.createdHiddenByFiltersDescription'),
        action: {
          label: t('patients.toasts.showAllPatients'),
          onClick: handleShowAllPatients
        }
      });
    },
    [
      activityReferenceTimestamp,
      handleShowAllPatients,
      props.advancedFilters,
      props.tabFilter,
      t
    ]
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
    },
    onCreateSuccess: handleCreateSuccess
  });
  const handleUploadDialogOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setUploadDialogPatient(null);
    }
  }, []);
  const uploadAttachmentsDialog = useUploadAttachmentsDialog({
    patientId: uploadDialogPatient?.id ?? '',
    isOpen: !!uploadDialogPatient,
    setOpen: handleUploadDialogOpenChange,
    canUpload: canUploadAttachments
  });
  const uploadAttachmentsDialogUi = useUploadAttachmentsDialogUi({
    uploadAttachmentsDialog
  });

  const patientsDataItems = props.patientsData.data;
  const data: Patient[] = useMemo(
    () =>
      patientsDataItems?.map((p) => ({
        id: p.id,
        customId: p.customId,
        name: p.fullName,
        familyId: p.familyId ?? null,
        family: p.family?.name,
        phone: p.phone,
        email: p.email,
        address: p.address,
        registered: p.createdAt,
        totalPaid: p.totalPaid,
        totalUnpaid: p.totalUnpaid,
        totalAmount: p.totalPaid + p.totalUnpaid,
        isActive: p.isActive,
        activityFilter: getPatientActivityFilter({
          visitCount: p.visitCount,
          lastVisitAt: p.lastVisitAt,
          referenceTimestamp: activityReferenceTimestamp
        }),
        gender: p.gender,
        dateOfBirth: p.dateOfBirth,
        visitCount: p.visitCount,
        lastVisitAt: p.lastVisitAt,
        avatar: p.photoUrl,
        allergyIds: p.allergies.map((a) => a.allergyId),
        linkCode: p.linkCode ?? null,
        linkToken: p.linkToken ?? null,
        primaryDentistId:
          (p as { primaryDentistId?: string | null }).primaryDentistId ?? null
      })) ?? [],
    [activityReferenceTimestamp, patientsDataItems]
  );

  useEffect(() => {
    const qrItems = data.flatMap((patient) => {
      const linkToken = patient.linkToken?.trim();
      const qrCodeUrl = getPatientQrCodeUrl(linkToken);

      if (
        !linkToken ||
        !qrCodeUrl ||
        prefetchedQrTokensRef.current.has(linkToken)
      ) {
        return [];
      }

      return [{ linkToken, qrCodeUrl }];
    });

    if (qrItems.length === 0) {
      return undefined;
    }

    return scheduleAfterFirstPaint(() => {
      for (const item of qrItems) {
        if (prefetchedQrTokensRef.current.has(item.linkToken)) {
          continue;
        }

        prefetchedQrTokensRef.current.add(item.linkToken);
        void prefetchImageSrc(item.qrCodeUrl).catch(() => undefined);
      }
    });
  }, [data]);

  const openPatientDialog = patientDialog.openDialog;
  const handleEdit = useCallback(
    (patient: Patient) => {
      setDialogPatient(patient);
      openPatientDialog();
    },
    [openPatientDialog]
  );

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

  const handleOpenQrDialog = useCallback((patient: Patient) => {
    const qrCodeUrl = getPatientQrCodeUrl(patient.linkToken);

    if (qrCodeUrl) {
      void prefetchImageSrc(qrCodeUrl).catch(() => undefined);
    }

    setQrDialogPatient(patient);
  }, []);

  const handleQrDialogOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setQrDialogPatient(null);
    }
  }, []);

  const handleOpenSendSmsDialog = useCallback(
    (patient: Patient, defaultMessage?: string) => {
      const patientPhoneRaw = patient.phone?.trim() ?? '';
      const patientPhone = patientPhoneRaw
        ? formatIsraelPalestinePhoneForLocalListDisplay(patientPhoneRaw)
        : '';

      sendSmsDialog.open({
        patientId: patient.id,
        patientName: patient.name,
        patientPhone,
        patientPhoneRaw,
        defaultMessage
      });
    },
    [sendSmsDialog]
  );

  const handleOpenAddToFamilyDialog = useCallback((patient: Patient) => {
    setAddToFamilyPatient(patient);
    setAddToFamilyOpenNonce((nonce) => nonce + 1);
  }, []);

  const handleCloseAddToFamilyDialog = useCallback(() => {
    setAddToFamilyPatient(null);
  }, []);

  useEffect(() => {
    if (!addToFamilyPatient) {
      addToFamilyPermissionToastShownRef.current = false;
      return;
    }
    if (!permissions.isPermissionsReady) {
      return;
    }
    if (canManageFamilyMembers) {
      addToFamilyPermissionToastShownRef.current = false;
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

  const columns: ColumnDef<Patient>[] = useMemo(() => {
    const baseColumns: ColumnDef<Patient>[] = [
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
        meta: { columnSettingsDefaultVisible: false },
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

          const displayPhone =
            formatIsraelPalestinePhoneForLocalListDisplay(phone);

          return (
            <CopyableText
              value={displayPhone}
              textClassName="text-text-primary"
            />
          );
        }
      },
      {
        accessorKey: 'totalAmount',
        header: t('patients.columns.totalAmount'),
        meta: { align: 'center' },
        cell: (info) => {
          const value = parseNumeric(
            info.getValue<number | null | undefined>()
          );

          return (
            <span dir="ltr" className="font-medium text-text-primary">
              {formatCurrency(value)}
            </span>
          );
        }
      },
      {
        accessorKey: 'totalPaid',
        header: t('patients.columns.totalPaid'),
        meta: { align: 'center' },
        cell: (info) => {
          const value = parseNumeric(
            info.getValue<number | null | undefined>()
          );

          return (
            <span dir="ltr" className="text-success font-medium">
              {formatCurrency(value)}
            </span>
          );
        }
      },
      {
        accessorKey: 'totalUnpaid',
        header: t('patients.columns.totalUnpaid'),
        meta: { align: 'center' },
        cell: (info) => {
          const value = parseNumeric(
            info.getValue<number | null | undefined>()
          );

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

    return [
      ...baseColumns,
      {
        id: 'actions',
        header: '',
        meta: { align: 'center' }
      } as ColumnDef<Patient>
    ];
  }, [t]);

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
    openPatientDialog();
  }, [canCreatePatients, openPatientDialog, permissions.isPermissionsReady, t]);
  const action = useMemo<DataTableAction>(
    () => ({
      label: t('patients.action.addPatient'),
      icon: PlusIcon,
      onClick: () => openAddDialog()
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

  const rowActions: DataTableRowActionsConfig<Patient> | undefined = useMemo(
    () => ({
      mode: 'menu',
      menuWidthClassName: 'w-52',
      enableRowContextMenu: true,
      getActions: (patient) => {
        const preferredDentistId =
          patient.primaryDentistId ?? permissions.dentistId ?? null;
        const canRowAddVisit =
          permissions.isPermissionsReady &&
          clinical.canView &&
          !!preferredDentistId &&
          clinical.canCreateEditForDentist(preferredDentistId);
        const hasPhone = !!patient.phone?.trim();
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

        actions.push({
          key: 'upload-files',
          label: t('patientDetail.uploadFilesAction'),
          icon: FileArrowUpIcon,
          permission: { permission: PERMISSIONS.UPLOADS_CREATE },
          onClick: handleUploadFiles
        });

        if (patient.linkToken) {
          actions.push({
            key: 'qr',
            label: t('patientDetail.linkCode.qrTitle'),
            icon: QrCodeIcon,
            onClick: handleOpenQrDialog
          });
        }

        actions.push({
          key: 'family',
          label: patient.familyId
            ? t('families.dialog.editTitle')
            : t('families.action.addToFamily'),
          icon: UsersFourIcon,
          permission: { permission: PERMISSIONS.FAMILIES_MANAGE_MEMBERS },
          onClick: handleOpenAddToFamilyDialog
        });

        if (hasPhone) {
          actions.push({
            key: 'send-sms',
            label: t('patientDetail.smsAction'),
            icon: ChatCircleDotsIcon,
            onClick: (row) => handleOpenSendSmsDialog(row)
          });
        }

        return actions;
      }
    }),
    [
      canManageFamilyMembers,
      clinical,
      handleAddVisit,
      handleEdit,
      handleOpenAddToFamilyDialog,
      handleOpenQrDialog,
      handleOpenSendSmsDialog,
      handleUploadFiles,
      permissions.dentistId,
      permissions.isPermissionsReady,
      t
    ]
  );

  const handleRowClick = useCallback(
    (patient: Patient) => {
      if (!patient.isActive) {
        return;
      }
      navigate({
        to: '/patients/$patientId',
        params: { patientId: patient.id }
      });
    },
    [navigate]
  );

  return {
    columns,
    data,
    tabs,
    action,
    rowActions,
    labels,
    patientDialog,
    qrDialog: {
      patient: qrDialogPatient,
      isOpen: !!qrDialogPatient,
      handleOpenChange: handleQrDialogOpenChange
    },
    addToFamilyDialog: {
      patient: addToFamilyPatient,
      isOpen: !!addToFamilyPatient,
      openNonce: addToFamilyOpenNonce,
      closeDialog: handleCloseAddToFamilyDialog
    },
    uploadAttachmentsDialogUi,
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    tabFilter: props.tabFilter,
    handleTabFilterChange: props.onTabFilterChange,
    handleRowClick
  };
}
