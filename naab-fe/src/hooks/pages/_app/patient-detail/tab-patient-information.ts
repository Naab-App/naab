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
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@naab/shared/phone';
import {
  type PatientInformationBadgeVariant,
  resolveAvailableBalanceBadgeVariant,
  resolvePatientGenderLabel,
  resolvePatientInformationDateTimeValue,
  resolvePatientInformationTextValue
} from '@/utils/pages/_app/patient-detail/patient-information-fields';

export interface TabPatientInformationItem {
  label: string;
  value: string;
  href?: string;
  phoneDialRaw?: string;
  isMonospace?: boolean;
  isPlaceholder?: boolean;
  badgeVariant?: PatientInformationBadgeVariant;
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

function useTabPatientInformation(options: TabPatientInformationOptions) {
  const { t, i18n } = useTranslation();
  const patient = options.patientDetail.patient;
  const canRefundBalance = options.refundBalanceDialog.canRefund;
  const openRefundBalanceDialog = options.refundBalanceDialog.openDialog;

  return useMemo(() => {
    const notAvailable = t('patientDetail.patientInformation.notAvailable');
    const patientPhone = patient?.phone?.trim()
      ? formatIsraelPalestinePhoneForLocalListDisplay(patient.phone)
      : (patient?.phone ?? null);

    let personalItems: TabPatientInformationItem[] = [];
    if (patient) {
      const availableBalance = parseNumeric(patient.availableBalance);

      personalItems = [
        {
          label: t('patientDetail.patientInformation.fields.fullName'),
          ...resolvePatientInformationTextValue(patient.name, notAvailable)
        },
        {
          label: t('patientDetail.patientInformation.fields.gender'),
          value: resolvePatientGenderLabel(patient.gender, t),
          isPlaceholder: !patient.gender
        },
        ...(patient.family
          ? [
              {
                label: t('patientDetail.patientInformation.fields.family'),
                ...resolvePatientInformationTextValue(
                  patient.family.name,
                  notAvailable
                )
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
          value: formatCurrency(availableBalance),
          isPlaceholder: false,
          badgeVariant: resolveAvailableBalanceBadgeVariant(availableBalance),
          action:
            availableBalance > 0 && canRefundBalance
              ? {
                  label: t('patientDetail.refundBalanceDialog.button'),
                  onClick: openRefundBalanceDialog
                }
              : undefined
        }
      ];
    }

    const contactItems: TabPatientInformationItem[] = patient
      ? [
          {
            label: t('patientDetail.patientInformation.fields.phone'),
            ...resolvePatientInformationTextValue(patientPhone, notAvailable),
            phoneDialRaw: patient.phone?.trim() || undefined
          },
          {
            label: t('patientDetail.patientInformation.fields.email'),
            ...resolvePatientInformationTextValue(patient.email, notAvailable),
            href: patient.email ? `mailto:${patient.email}` : undefined
          }
        ]
      : [];

    const addressItems: TabPatientInformationItem[] = patient
      ? [
          {
            label: t('patientDetail.patientInformation.fields.address'),
            ...resolvePatientInformationTextValue(patient.address, notAvailable)
          },
          {
            label: t('patientDetail.patientInformation.fields.city'),
            ...resolvePatientInformationTextValue(patient.city, notAvailable)
          },
          {
            label: t('patientDetail.patientInformation.fields.state'),
            ...resolvePatientInformationTextValue(patient.state, notAvailable)
          },
          {
            label: t('patientDetail.patientInformation.fields.postalCode'),
            ...resolvePatientInformationTextValue(
              patient.postalCode,
              notAvailable
            )
          },
          {
            label: t('patientDetail.patientInformation.fields.country'),
            ...resolvePatientInformationTextValue(patient.country, notAvailable)
          }
        ]
      : [];

    const systemItems: TabPatientInformationItem[] = patient
      ? [
          {
            label: t('patientDetail.patientInformation.fields.createdAt'),
            ...resolvePatientInformationDateTimeValue(
              patient.createdAt,
              i18n.language,
              notAvailable
            ),
            isMonospace: true
          },
          {
            label: t('patientDetail.patientInformation.fields.updatedAt'),
            ...resolvePatientInformationDateTimeValue(
              patient.updatedAt,
              i18n.language,
              notAvailable
            ),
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
  const { t } = useTranslation();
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
    enabled: options.attachmentDropLayer.canViewAttachments
  });
  const attachmentsSection = useAttachmentsSection({
    patientAttachments,
    patientId: options.patientDetail.patientId
  });

  return useMemo(() => {
    const { sections } = tabPatientInformation;
    const hasContactInformation = sections.contact.items.some(
      (item) => !item.isPlaceholder
    );
    const hasAttachmentHeaderActions =
      patientAttachments.attachments.length > 0;
    const showDeleteSelectedButton =
      attachmentsSection.hasSelectedImageAttachments &&
      attachmentsSection.canDelete;

    return {
      ...tabPatientInformation,
      refundBalanceDialog,
      isUploadDialogOpen: options.patientDetail.isUploadDialogOpen,
      canViewAttachments: options.attachmentDropLayer.canViewAttachments,
      canUploadAttachments: options.attachmentDropLayer.canUploadAttachments,
      isStorageFull: options.attachmentDropLayer.isStorageFull,
      patientAttachments,
      attachmentsSection,
      openUploadDialog: options.attachmentDropLayer.openUploadDialog,
      hasContactInformation,
      hasAttachmentHeaderActions,
      showDeleteSelectedButton,
      uploadActionDisabled: !options.attachmentDropLayer.canUploadAttachments,
      uploadActionDisabledReason: !options.attachmentDropLayer
        .canUploadAttachments
        ? t('errors.permissionDenied')
        : null,
      deleteSelectedButtonLabel: t(
        'patientDetail.attachments.deleteSelectedButton',
        {
          count: attachmentsSection.selectedImageAttachmentCount
        }
      ),
      uploadButtonLabel: t('patientDetail.attachments.uploadButton')
    };
  }, [
    attachmentsSection,
    options.attachmentDropLayer.canUploadAttachments,
    options.attachmentDropLayer.canViewAttachments,
    options.attachmentDropLayer.isStorageFull,
    options.attachmentDropLayer.openUploadDialog,
    options.patientDetail.isUploadDialogOpen,
    patientAttachments,
    refundBalanceDialog,
    t,
    tabPatientInformation
  ]);
}

export type TabPatientInformationPageHook = ReturnType<
  typeof useTabPatientInformationPage
>;
