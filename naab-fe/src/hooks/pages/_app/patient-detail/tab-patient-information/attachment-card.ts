import { useCallback } from 'react';
import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { getAttachmentAppearance } from '@/utils/pages/_app/patient-detail/tab-patient-information/attachment-file-appearance';
import {
  isImageAttachmentType,
  type PatientAttachment,
  type PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { cn } from '@/utils/common/cn';
import { formatDate } from '@/utils/common/date-format';
import { isPdfFile } from '@/utils/common/pdf-preview';

export interface AttachmentCardPropsHook {
  attachment: PatientAttachment;
  patientAttachments: PatientAttachmentsHook;
  language: string;
  onAttachmentClick: (
    attachment: PatientAttachment,
    event: { shiftKey: boolean }
  ) => void;
  canDelete: boolean;
  isSelected: boolean;
}

export function useAttachmentCard(props: AttachmentCardPropsHook) {
  const { t } = useTranslation();
  const appearance = getAttachmentAppearance({
    type: props.attachment.type,
    contentType: props.attachment.contentType,
    fileName: props.attachment.name
  });
  const isImage = isImageAttachmentType(props.attachment.type);
  const isPdf = isPdfFile(props.attachment.name, props.attachment.contentType);
  const isPreviewable = isImage || isPdf;
  const previewImageSrc =
    props.attachment.thumbnailUrl ?? props.attachment.url;

  const activatePreview = useCallback(() => {
    if (!isPreviewable) {
      return;
    }

    props.onAttachmentClick(props.attachment, { shiftKey: false });
  }, [isPreviewable, props.attachment, props.onAttachmentClick]);

  const handleRootClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (event.shiftKey && isImage) {
        props.onAttachmentClick(props.attachment, { shiftKey: true });

        return;
      }

      activatePreview();
    },
    [activatePreview, isImage, props.attachment, props.onAttachmentClick]
  );

  const handleDeleteClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      props.patientAttachments.requestDelete(props.attachment);
    },
    [props.attachment, props.patientAttachments]
  );

  const rootClassName = cn(
    'group relative flex items-center gap-3 p-3 rounded-xl border border-border-default bg-background-card hover:bg-background-surface/50 transition-colors duration-200',
    isPreviewable && 'cursor-pointer',
    props.isSelected &&
      'ring-2 ring-primary border-primary/40 bg-background-surface/80'
  );

  return {
    appearance,
    isImage,
    previewImageSrc,
    rootClassName,
    handleRootClick,
    handleDeleteClick,
    deleteTooltip: t('common.delete'),
    attachmentName: props.attachment.name,
    typeLabel: props.patientAttachments.typeLabels[props.attachment.type],
    fileSize: props.patientAttachments.formatFileSize(props.attachment.size),
    formattedDate: formatDate(props.language, props.attachment.uploadedAt),
    canDelete: props.canDelete
  };
}
