import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { BALANCE_SYSTEM_ENABLED } from '@/constants/core/feature-flags';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useAttachmentsSection } from '@/hooks/pages/_app/patient-detail/attachments-section';
import { useGlobalDropOverlay } from '@/hooks/pages/_app/patient-detail/global-drop-overlay';
import { usePatientAttachments } from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { useUploadAttachmentsDialog } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { useUploadAttachmentsDialogUi } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog-ui';
import { formatCurrency } from '@/utils/common/currency';
import { formatDateTime } from '@/utils/common/date-format';
import {
  getPatientAttachmentDropPayload,
  isPatientAttachmentFile
} from '@/utils/common/patient-attachment-upload';

type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'success'
  | 'warning';

export interface TabPatientInformationItem {
  label: string;
  value: string;
  href?: string;
  isMonospace?: boolean;
  isPlaceholder?: boolean;
  badgeVariant?: BadgeVariant;
}

export type TabPatientInformationHook = ReturnType<
  typeof useTabPatientInformation
>;

interface TabPatientInformationOptions {
  patientDetail: PatientDetailHook;
}

export function useTabPatientInformation(
  options: TabPatientInformationOptions
) {
  const { t, i18n } = useTranslation();
  const patient = options.patientDetail.patient;
  const notAvailable = t('patientDetail.patientInformation.notAvailable');

  const getTextValue = (value: string | null | undefined) => {
    const trimmed = value?.trim();
    if (trimmed) {
      return { value: trimmed, isPlaceholder: false };
    }

    return { value: notAvailable, isPlaceholder: true };
  };

  const getDateTimeValue = (value: string | null | undefined) => {
    if (!value) {
      return { value: notAvailable, isPlaceholder: true };
    }

    return {
      value: formatDateTime(i18n.language, value),
      isPlaceholder: false
    };
  };

  const genderLabels = {
    male: t('patientDetail.patientInformation.gender.male'),
    female: t('patientDetail.patientInformation.gender.female'),
    other: t('patientDetail.patientInformation.gender.other'),
    unknown: t('patientDetail.patientInformation.gender.unknown')
  };

  const getGenderLabel = (value: string | null | undefined) => {
    if (value === 'male' || value === 'female' || value === 'other') {
      return genderLabels[value];
    }

    return genderLabels.unknown;
  };

  const hasNonZeroBalance =
    BALANCE_SYSTEM_ENABLED &&
    patient?.availableBalance != null &&
    Number(patient.availableBalance) !== 0;

  const personalItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.fullName'),
          value: getTextValue(patient.name).value,
          isPlaceholder: getTextValue(patient.name).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.gender'),
          value: getGenderLabel(patient.gender),
          isPlaceholder: !patient.gender
        },
        ...(patient.age != null
          ? [
              {
                label: t('patientDetail.patientInformation.fields.age'),
                value: String(patient.age),
                isPlaceholder: false
              }
            ]
          : []),
        ...(hasNonZeroBalance
          ? [
              {
                label: t(
                  'patientDetail.patientInformation.fields.availableBalance'
                ),
                value: formatCurrency(patient.availableBalance),
                isPlaceholder: false,
                badgeVariant: (Number(patient.availableBalance) < 0
                  ? 'destructive'
                  : 'success') as BadgeVariant
              }
            ]
          : [])
      ]
    : [];

  const contactItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.phone'),
          value: getTextValue(patient.phone).value,
          isPlaceholder: getTextValue(patient.phone).isPlaceholder,
          href: patient.phone ? `tel:${patient.phone}` : undefined
        },
        {
          label: t('patientDetail.patientInformation.fields.email'),
          value: getTextValue(patient.email).value,
          isPlaceholder: getTextValue(patient.email).isPlaceholder,
          href: patient.email ? `mailto:${patient.email}` : undefined
        }
      ]
    : [];

  const addressItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.address'),
          value: getTextValue(patient.address).value,
          isPlaceholder: getTextValue(patient.address).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.city'),
          value: getTextValue(patient.city).value,
          isPlaceholder: getTextValue(patient.city).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.state'),
          value: getTextValue(patient.state).value,
          isPlaceholder: getTextValue(patient.state).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.postalCode'),
          value: getTextValue(patient.postalCode).value,
          isPlaceholder: getTextValue(patient.postalCode).isPlaceholder
        },
        {
          label: t('patientDetail.patientInformation.fields.country'),
          value: getTextValue(patient.country).value,
          isPlaceholder: getTextValue(patient.country).isPlaceholder
        }
      ]
    : [];

  const systemItems: TabPatientInformationItem[] = patient
    ? [
        {
          label: t('patientDetail.patientInformation.fields.createdAt'),
          value: getDateTimeValue(patient.createdAt).value,
          isPlaceholder: getDateTimeValue(patient.createdAt).isPlaceholder,
          isMonospace: true
        },
        {
          label: t('patientDetail.patientInformation.fields.updatedAt'),
          value: getDateTimeValue(patient.updatedAt).value,
          isPlaceholder: getDateTimeValue(patient.updatedAt).isPlaceholder,
          isMonospace: true
        }
      ]
    : [];

  const notesValue = patient?.notes?.trim()
    ? patient.notes
    : t('patientDetail.noNotes');

  return {
    patient,
    sections: {
      personal: {
        title: t('patientDetail.patientInformation.sections.personal'),
        items: personalItems
      },
      contact: {
        title: t('patientDetail.patientInformation.sections.contact'),
        items: contactItems
      },
      address: {
        title: t('patientDetail.patientInformation.sections.address'),
        items: addressItems
      },
      notes: {
        title: t('patientDetail.patientInformation.sections.notes'),
        value: notesValue
      },
      system: {
        title: t('patientDetail.patientInformation.sections.system'),
        items: systemItems
      },
      allergies: {
        title: t('patientAllergies.sectionTitle'),
        items: patient?.allergies ?? [],
        hasDangerAllergy: patient?.hasDangerAllergy ?? false
      },
      attachments: {
        title: t('patientDetail.attachments.title')
      }
    }
  };
}

export type TabPatientInformationPageHook = ReturnType<
  typeof useTabPatientInformationPage
>;

interface TabPatientInformationPageOptions {
  patientDetail: PatientDetailHook;
}

export function useTabPatientInformationPage(
  options: TabPatientInformationPageOptions
) {
  const isUploadDialogOpen = options.patientDetail.isUploadDialogOpen;
  const setIsUploadDialogOpen = options.patientDetail.setIsUploadDialogOpen;
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canViewAttachments =
    isPermissionsReady && hasPermission(PERMISSIONS.UPLOADS_READ);
  const canUploadAttachments =
    canViewAttachments && hasPermission(PERMISSIONS.UPLOADS_CREATE);

  const tabPatientInformation = useTabPatientInformation({
    patientDetail: options.patientDetail
  });
  const patientAttachments = usePatientAttachments({
    patientDetail: options.patientDetail,
    enabled: canViewAttachments
  });
  const uploadAttachmentsDialog = useUploadAttachmentsDialog({
    patientId: options.patientDetail.patient?.id ?? '',
    isOpen: isUploadDialogOpen,
    setOpen: setIsUploadDialogOpen,
    canUpload: canUploadAttachments
  });
  const uploadAttachmentsDialogUi = useUploadAttachmentsDialogUi({
    uploadAttachmentsDialog
  });
  const storageLimit = useSubscriptionLimit('storage');
  const attachmentsSection = useAttachmentsSection({
    patientAttachments,
    storageLimit
  });
  const isStorageFull = !storageLimit.allowed;

  const pendingDropFilesRef = useRef<File[]>([]);
  const pendingDropHasDirectoriesRef = useRef(false);
  const dropOpenTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleUploadDialogOpen = useCallback(() => {
    if (dropOpenTimeoutRef.current) {
      clearTimeout(dropOpenTimeoutRef.current);
    }
    dropOpenTimeoutRef.current = setTimeout(() => {
      setIsUploadDialogOpen(true);
      dropOpenTimeoutRef.current = null;
    }, 0);
  }, []);

  useEffect(() => {
    return () => {
      if (dropOpenTimeoutRef.current) {
        clearTimeout(dropOpenTimeoutRef.current);
      }
    };
  }, []);

  const handleGlobalDrop = useCallback(
    (dataTransfer: DataTransfer | null | undefined) => {
      if (!canUploadAttachments || isStorageFull) return;
      const dropPayload = getPatientAttachmentDropPayload(dataTransfer);
      const hasValidFiles = dropPayload.files.some((file) =>
        isPatientAttachmentFile(file)
      );

      if (!hasValidFiles) {
        uploadAttachmentsDialog.handleFilesSelect(dropPayload.files, {
          hasDirectories: dropPayload.hasDirectories
        });

        return;
      }

      pendingDropFilesRef.current = dropPayload.files;
      pendingDropHasDirectoriesRef.current = dropPayload.hasDirectories;
      scheduleUploadDialogOpen();
    },
    [
      canUploadAttachments,
      isStorageFull,
      scheduleUploadDialogOpen,
      uploadAttachmentsDialog.handleFilesSelect
    ]
  );

  useEffect(() => {
    if (!isUploadDialogOpen || pendingDropFilesRef.current.length === 0) return;
    const files = pendingDropFilesRef.current;
    const hasDirectories = pendingDropHasDirectoriesRef.current;
    pendingDropFilesRef.current = [];
    pendingDropHasDirectoriesRef.current = false;
    uploadAttachmentsDialog.handleFilesSelect(files, {
      hasDirectories
    });
  }, [isUploadDialogOpen, uploadAttachmentsDialog.handleFilesSelect]);

  useEffect(() => {
    if (isUploadDialogOpen || typeof document === 'undefined') return;

    const cleanupId = setTimeout(() => {
      const hasOpenOverlay = Boolean(
        document.querySelector(
          '[data-slot="dialog-overlay"][data-state="open"], [data-slot="drawer-overlay"][data-state="open"], [data-slot="steps-dialog-overlay"][data-state="open"]'
        )
      );

      if (!hasOpenOverlay && document.body.style.pointerEvents === 'none') {
        document.body.style.pointerEvents = '';
      }
    }, 0);

    return () => {
      clearTimeout(cleanupId);
    };
  }, [isUploadDialogOpen]);

  const globalDropOverlay = useGlobalDropOverlay({
    onDrop: handleGlobalDrop,
    isEnabled: canUploadAttachments && !isUploadDialogOpen,
    isStorageFull
  });

  const openUploadDialog = useCallback(() => {
    if (!canUploadAttachments) return;
    setIsUploadDialogOpen(true);
  }, [canUploadAttachments]);

  return {
    ...tabPatientInformation,
    isUploadDialogOpen,
    canViewAttachments,
    canUploadAttachments,
    isStorageFull,
    storageLimit,
    patientAttachments,
    uploadAttachmentsDialogUi,
    attachmentsSection,
    globalDropOverlay,
    openUploadDialog
  };
}
