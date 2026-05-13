import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useAttachmentsSection } from '@/hooks/pages/_app/patient-detail/attachments-section';
import type { PatientAttachmentDropLayerHook } from '@/hooks/pages/_app/patient-detail/patient-attachment-drop-layer';
import { usePatientAttachments } from '@/hooks/pages/_app/patient-detail/patient-attachments';
import {
  type RefundBalanceDialogHook,
  useRefundBalanceDialog
} from '@/hooks/pages/_app/patient-detail/refund-balance-dialog';
import { formatCurrency } from '@/utils/common/currency';
import { formatDateTime } from '@/utils/common/date-format';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';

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
  phoneDialRaw?: string;
  isMonospace?: boolean;
  isPlaceholder?: boolean;
  badgeVariant?: BadgeVariant;
  action?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  };
}

interface TabPatientInformationOptions {
  patientDetail: PatientDetailHook;
  refundBalanceDialog: RefundBalanceDialogHook;
}

export function useTabPatientInformation(
  options: TabPatientInformationOptions
) {
  const { t, i18n } = useTranslation();
  const patient = options.patientDetail.patient;
  const canRefundBalance = options.refundBalanceDialog.canRefund;
  const openRefundBalanceDialog = options.refundBalanceDialog.openDialog;

  return useMemo(() => {
    const notAvailable = t('patientDetail.patientInformation.notAvailable');
    const patientPhone = patient?.phone?.trim()
      ? formatIsraelPalestinePhoneForLocalListDisplay(patient.phone)
      : (patient?.phone ?? null);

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

    const personalItems: TabPatientInformationItem[] = patient
      ? [
          {
            label: t('patientDetail.patientInformation.fields.fullName'),
            ...getTextValue(patient.name)
          },
          {
            label: t('patientDetail.patientInformation.fields.gender'),
            value: getGenderLabel(patient.gender),
            isPlaceholder: !patient.gender
          },
          ...(patient.family
            ? [
                {
                  label: t('patientDetail.patientInformation.fields.family'),
                  ...getTextValue(patient.family.name)
                }
              ]
            : []),
          ...(patient.age != null
            ? [
                {
                  label: t('patientDetail.patientInformation.fields.age'),
                  value: String(patient.age),
                  isPlaceholder: false
                }
              ]
            : []),
          {
            label: t(
              'patientDetail.patientInformation.fields.availableBalance'
            ),
            value: formatCurrency(patient.availableBalance ?? 0),
            isPlaceholder: false,
            badgeVariant: (Number(patient.availableBalance ?? 0) < 0
              ? 'destructive'
              : Number(patient.availableBalance ?? 0) > 0
                ? 'success'
                : 'default') as BadgeVariant,
            action:
              Number(patient.availableBalance ?? 0) > 0 && canRefundBalance
                ? {
                    label: t('patientDetail.refundBalanceDialog.button'),
                    onClick: openRefundBalanceDialog
                  }
                : undefined
          }
        ]
      : [];

    const contactItems: TabPatientInformationItem[] = patient
      ? [
          {
            label: t('patientDetail.patientInformation.fields.phone'),
            ...getTextValue(patientPhone),
            phoneDialRaw: patient.phone?.trim() || undefined
          },
          {
            label: t('patientDetail.patientInformation.fields.email'),
            ...getTextValue(patient.email),
            href: patient.email ? `mailto:${patient.email}` : undefined
          }
        ]
      : [];

    const addressItems: TabPatientInformationItem[] = patient
      ? [
          {
            label: t('patientDetail.patientInformation.fields.address'),
            ...getTextValue(patient.address)
          },
          {
            label: t('patientDetail.patientInformation.fields.city'),
            ...getTextValue(patient.city)
          },
          {
            label: t('patientDetail.patientInformation.fields.state'),
            ...getTextValue(patient.state)
          },
          {
            label: t('patientDetail.patientInformation.fields.postalCode'),
            ...getTextValue(patient.postalCode)
          },
          {
            label: t('patientDetail.patientInformation.fields.country'),
            ...getTextValue(patient.country)
          }
        ]
      : [];

    const systemItems: TabPatientInformationItem[] = patient
      ? [
          {
            label: t('patientDetail.patientInformation.fields.createdAt'),
            ...getDateTimeValue(patient.createdAt),
            isMonospace: true
          },
          {
            label: t('patientDetail.patientInformation.fields.updatedAt'),
            ...getDateTimeValue(patient.updatedAt),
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
  }, [canRefundBalance, i18n.language, openRefundBalanceDialog, patient, t]);
}

interface TabPatientInformationPageOptions {
  patientDetail: PatientDetailHook;
  attachmentDropLayer: PatientAttachmentDropLayerHook;
}

export function useTabPatientInformationPage(
  options: TabPatientInformationPageOptions
) {
  const { attachmentDropLayer } = options;
  const {
    canViewAttachments,
    canUploadAttachments,
    isStorageFull,
    openUploadDialog
  } = attachmentDropLayer;

  const refundBalanceDialog = useRefundBalanceDialog({
    patientId: options.patientDetail.patientId,
    availableBalance: options.patientDetail.patient?.availableBalance ?? 0
  });
  const tabPatientInformation = useTabPatientInformation({
    patientDetail: options.patientDetail,
    refundBalanceDialog
  });
  const patientAttachments = usePatientAttachments({
    patientDetail: options.patientDetail,
    enabled: canViewAttachments
  });
  const attachmentsSection = useAttachmentsSection({
    patientAttachments,
    patientId: options.patientDetail.patient?.id
  });

  return useMemo(
    () => ({
      ...tabPatientInformation,
      refundBalanceDialog,
      isUploadDialogOpen: options.patientDetail.isUploadDialogOpen,
      canViewAttachments,
      canUploadAttachments,
      isStorageFull,
      patientAttachments,
      attachmentsSection,
      openUploadDialog
    }),
    [
      attachmentsSection,
      canUploadAttachments,
      canViewAttachments,
      isStorageFull,
      openUploadDialog,
      options.patientDetail.isUploadDialogOpen,
      patientAttachments,
      refundBalanceDialog,
      tabPatientInformation
    ]
  );
}

export type TabPatientInformationPageHook = ReturnType<
  typeof useTabPatientInformationPage
>;
