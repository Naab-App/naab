import { ImageIcon, XIcon } from '@phosphor-icons/react';
import { CachedImage } from '@/components/common/cached-image';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/dialogts/ui/dialog';
import { getAttachmentPreviewSrc } from '@/components/pages/_app/patient-detail/tab-patient-information/attachment-preview-src';
import { IconButton } from '@/components/ui/icon-button';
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
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[70dvh] max-h-[70dvh] w-full min-w-0 flex-col gap-0 overflow-hidden p-0 md:size-[min(70dvh,calc(100vw-2rem))]"
      >
        <DialogHeader className="flex flex-row items-center gap-3 px-5 pb-3 pt-4 bg-background-base border-b border-border-subtle md:bg-background-surface min-w-0">
          <div className="rounded-xl bg-background-base p-2 border shrink-0">
            <ImageIcon size={24} weight="duotone" />
          </div>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <DialogTitle className="min-w-0 overflow-hidden">
              <TruncateText className="min-w-0">{attachment.name}</TruncateText>
            </DialogTitle>
            <p className="text-xs text-text-tertiary text-start">
              {props.patientAttachments.formatFileSize(attachment.size)}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <DialogClose asChild>
              <IconButton
                variant="ghost"
                size="iconSm"
                roundness="full"
                icon={XIcon}
                iconProps={{ className: 'size-5' }}
              />
            </DialogClose>
          </div>
        </DialogHeader>
        <div className="min-h-0 w-full flex-1 overflow-hidden bg-background-base p-4 md:p-6">
          <CachedImage
            src={previewImageSrc}
            alt={attachment.name}
            className="block size-full min-h-0 object-contain rounded-lg"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
