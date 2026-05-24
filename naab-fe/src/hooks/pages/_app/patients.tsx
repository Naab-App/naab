import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { PatientListResponse } from '@/lib/convex/data/patients/types';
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
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { useUploadAttachmentsDialog } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { useUploadAttachmentsDialogUi } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog-ui';
import { canPatientRowAddVisit } from '@/hooks/pages/_app/patients/can-patient-row-add-visit';
import {
  type PatientRow,
  mapPatientListItemToRow
} from '@/hooks/pages/_app/patients/patient-row';
import { usePatientDetailPreload } from '@/hooks/pages/_app/patients/patient-detail-preload';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { useSendSmsDialog } from '@/stores/dialogs/selectors';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@naab/shared/phone';
import type { PatientActivityFilter } from '@/utils/common/patient-activity-filter';

export { buildPatientsColumns } from '@/hooks/pages/_app/patients/patients-columns';
export type { PatientRow } from '@/hooks/pages/_app/patients/patient-row';

interface PatientsPropsHook {
  patientsData: PatientListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: PatientActivityFilter;
  onTabFilterChange: (value: PatientActivityFilter) => void;
  columns: ColumnDef<PatientRow>[];
  referenceTimestamp: number;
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

  const [dialogPatient, setDialogPatient] = useState<PatientRow | null>(null);
  const [addToFamilyPatient, setAddToFamilyPatient] = useState<PatientRow | null>(
    null
  );
  const [uploadDialogPatient, setUploadDialogPatient] =
    useState<PatientRow | null>(null);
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
  const data: PatientRow[] = useMemo(
    () =>
      patientsDataItems?.map((item) =>
        mapPatientListItemToRow(item, props.referenceTimestamp)
      ) ?? [],
    [patientsDataItems, props.referenceTimestamp]
  );

  const openPatientDialog = patientDialog.openDialog;
  const handleEdit = useCallback(
    (patient: PatientRow) => {
      setDialogPatient(patient);
      openPatientDialog();
    },
    [openPatientDialog]
  );

  const handleAddVisit = useCallback(
    (patient: PatientRow) => {
      setPendingAddVisit(patient.id);
      navigate({
        to: '/patients/$patientId',
        params: { patientId: patient.id },
        search: (prev) => ({ ...prev, tab: 'teeth-diagram' })
      });
    },
    [navigate, setPendingAddVisit]
  );

  const handleUploadFiles = useCallback((patient: PatientRow) => {
    setUploadDialogPatient(patient);
  }, []);

  const handleOpenSendSmsDialog = useCallback(
    (patient: PatientRow, defaultMessage?: string) => {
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

  const handleOpenAddToFamilyDialog = useCallback((patient: PatientRow) => {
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

  const tabs = useMemo<DataTableTabsConfig<PatientRow>>(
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

  const rowActions: DataTableRowActionsConfig<PatientRow> | undefined = useMemo(
    () => ({
      mode: 'menu',
      menuWidthClassName: 'w-52',
      enableRowContextMenu: true,
      getActions: (patient) => {
        if (patient.isOptimistic) {
          return [];
        }

        const canRowAddVisit = canPatientRowAddVisit({
          isPermissionsReady: permissions.isPermissionsReady,
          visitsTreatmentPlansPermissions,
          patientPrimaryDentistId: patient.primaryDentistId,
          currentUserDentistId: permissions.dentistId
        });
        const hasPhone = !!patient.phone?.trim();
        const actions: DataTableRowAction<PatientRow>[] = [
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
      visitsTreatmentPlansPermissions,
      handleAddVisit,
      handleEdit,
      handleOpenAddToFamilyDialog,
      handleOpenSendSmsDialog,
      handleUploadFiles,
      permissions.dentistId,
      permissions.isPermissionsReady,
      t
    ]
  );

  const handleRowClick = useCallback(
    (patient: PatientRow) => {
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
    (patient: PatientRow) => {
      if (patient.isOptimistic) {
        return;
      }

      patientDetailPreload(patient.id);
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
