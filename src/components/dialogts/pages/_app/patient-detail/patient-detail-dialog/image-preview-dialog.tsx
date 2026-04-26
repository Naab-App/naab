import { ImageIcon } from '@phosphor-icons/react';
import { CachedImage } from '@/components/common/cached-image';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { getAttachmentPreviewSrc } from '@/components/pages/_app/patient-detail/tab-patient-information/attachment-preview-src';
import type {
  PatientAttachment,
  PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';

interface ImagePreviewDialogProps {
  attachment: PatientAttachment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientAttachments: PatientAttachmentsHook;
}

export function ImagePreviewDialog(props: ImagePreviewDialogProps) {
  const attachment = props.attachment;
  if (!attachment) return null;
  const previewImageSrc = getAttachmentPreviewSrc(attachment);

  return (
    <DialogWrapper
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={attachment.name}
      subtitle={props.patientAttachments.formatFileSize(attachment.size)}
      icon={ImageIcon}
      maxWidth="md:size-[min(70dvh,calc(100vw-2rem))]"
      contentClassName="flex h-[70dvh] max-h-[70dvh] w-full min-w-0 flex-col gap-0 overflow-hidden"
      bodyClassName="gap-0 overflow-hidden bg-background-base p-4 md:p-6"
      hideFooter
    >
      <CachedImage
        src={previewImageSrc}
        alt={attachment.name}
        className="block size-full min-h-0 object-contain rounded-lg"
      />
    </DialogWrapper>
  );
}
