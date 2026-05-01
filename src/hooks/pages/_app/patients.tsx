import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { PatientListResponse } from '@/lib/convex/data/patients/types';
import {
  BellRingingIcon,
  CalendarPlusIcon,
  ChatCircleDotsIcon,
  FileArrowUpIcon,
  PencilSimpleIcon,
  PhoneIcon,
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
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { useSendSmsDialog } from '@/stores/dialogs/selectors';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';
import { usePendingPatientDetailActionStore } from '@/stores/pending-patient-detail-action';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';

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
  gender: 'male' | 'female' | 'other' | null;
  dateOfBirth: string | null;
  avatar: string | null;
  allergyIds: string[];
  linkCode: string | null;
  linkToken: string | null;
}

type PatientTabFilter = 'all' | 'active' | 'inactive';

interface PatientsPropsHook {
  patientsData: PatientListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: PatientTabFilter;
  onTabFilterChange: (value: PatientTabFilter) => void;
}

export type PatientsHook = ReturnType<typeof usePatients>;

export function usePatients(props: PatientsPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tabFilter, onTabFilterChange } = props;

  const [dialogPatient, setDialogPatient] = useState<Patient | null>(null);
  const [qrDialogPatient, setQrDialogPatient] = useState<Patient | null>(null);
  const [addToFamilyPatient, setAddToFamilyPatient] = useState<Patient | null>(
    null
  );
  const [addToFamilyOpenNonce, setAddToFamilyOpenNonce] = useState(0);
  const sendSmsDialog = useSendSmsDialog();
  const setPendingAddVisit = usePendingAddVisitStore(
    (state) => state.setPending
  );
  const setPendingUpload = usePendingPatientDetailActionStore(
    (state) => state.setPendingUpload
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
        gender: p.gender,
        dateOfBirth: p.dateOfBirth,
        avatar: p.photoUrl,
        allergyIds: p.allergies.map((a) => a.allergyId),
        linkCode: p.linkCode ?? null,
        linkToken: p.linkToken ?? null
      })) ?? [],
    [patientsDataItems]
  );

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

  const handlePhoneCall = useCallback(
    (patient: Patient) => {
      const patientPhoneRaw = patient.phone?.trim();
      if (!patientPhoneRaw) {
        return;
      }

      if (window.matchMedia('(pointer: coarse)').matches) {
        window.location.href = `tel:${patientPhoneRaw}`;

        return;
      }

      const patientPhone =
        formatIsraelPalestinePhoneForLocalListDisplay(patientPhoneRaw);

      void navigator.clipboard.writeText(patientPhone);
      toast.success(t('patientDetail.phoneCopied'));
    },
    [t]
  );

  const handleUploadFiles = useCallback(
    (patient: Patient) => {
      setPendingUpload(patient.id);
      navigate({
        to: '/patients/$patientId',
        params: { patientId: patient.id }
      });
    },
    [navigate, setPendingUpload]
  );

  const handleOpenQrDialog = useCallback((patient: Patient) => {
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

  const handleSendVisitReminder = useCallback(
    (patient: Patient) => {
      handleOpenSendSmsDialog(
        patient,
        t('patientDetail.visitReminderTemplate')
      );
    },
    [handleOpenSendSmsDialog, t]
  );

  const handleOpenAddToFamilyDialog = useCallback((patient: Patient) => {
    setAddToFamilyPatient(patient);
    setAddToFamilyOpenNonce((nonce) => nonce + 1);
  }, []);

  const handleCloseAddToFamilyDialog = useCallback(() => {
    setAddToFamilyPatient(null);
  }, []);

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
      field: 'isActive',
      tabs: [
        { label: t('patients.tabs.active'), value: 'active' },
        { label: t('patients.tabs.inactive'), value: 'inactive' }
      ]
    }),
    [t]
  );

  const openAddDialog = useCallback(() => {
    setDialogPatient(null);
    openPatientDialog();
  }, [openPatientDialog]);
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
        const hasPhone = !!patient.phone?.trim();
        const actions: DataTableRowAction<Patient>[] = [
          {
            key: 'add-visit',
            label: t('patientDetail.addVisitAction'),
            icon: CalendarPlusIcon,
            onClick: handleAddVisit
          }
        ];

        if (hasPhone) {
          actions.push({
            key: 'call',
            label: t('patientDetail.callAction'),
            icon: PhoneIcon,
            onClick: handlePhoneCall
          });
        }

        actions.push({
          key: 'upload-files',
          label: t('patientDetail.uploadFilesAction'),
          icon: FileArrowUpIcon,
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

        actions.push(
          {
            key: 'edit',
            label: t('patientDetail.edit'),
            icon: PencilSimpleIcon,
            onClick: handleEdit
          },
          {
            key: 'family',
            label: patient.familyId
              ? t('families.dialog.editTitle')
              : t('families.action.addToFamily'),
            icon: UsersFourIcon,
            onClick: handleOpenAddToFamilyDialog
          }
        );

        if (hasPhone) {
          actions.push(
            {
              key: 'send-sms',
              label: t('patientDetail.smsAction'),
              icon: ChatCircleDotsIcon,
              onClick: (row) => handleOpenSendSmsDialog(row)
            },
            {
              key: 'send-visit-reminder',
              label: t('patientDetail.sendVisitReminderAction'),
              icon: BellRingingIcon,
              onClick: handleSendVisitReminder
            }
          );
        }

        return actions;
      }
    }),
    [
      handleAddVisit,
      handleEdit,
      handlePhoneCall,
      handleOpenAddToFamilyDialog,
      handleOpenQrDialog,
      handleOpenSendSmsDialog,
      handleSendVisitReminder,
      handleUploadFiles,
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
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    tabFilter,
    handleTabFilterChange: onTabFilterChange,
    handleRowClick
  };
}
