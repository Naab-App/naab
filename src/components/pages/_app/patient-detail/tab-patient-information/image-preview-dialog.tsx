import { DownloadSimpleIcon, ImageIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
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
  const { t } = useTranslation();
  const attachment = props.attachment;
  if (!attachment) return null;

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 gap-0 overflow-hidden md:w-auto md:min-w-80 md:min-h-64 md:max-w-[85vw] md:max-h-[85vh]"
      >
        <DialogHeader className="flex flex-row items-center gap-3 px-5 pb-3 pt-4 bg-background-base border-b border-border-subtle md:bg-background-surface min-w-0">
          <div className="rounded-xl bg-background-base p-2 border shrink-0">
            <ImageIcon size={24} weight="duotone" />
          </div>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <DialogTitle>
              <TruncateText>{attachment.name}</TruncateText>
            </DialogTitle>
            <p className="text-xs text-text-tertiary text-start">
              {props.patientAttachments.formatFileSize(attachment.size)}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="iconSm"
                    roundness="full"
                    onClick={() =>
                      props.patientAttachments.handleDownload(attachment)
                    }
                  />
                }
              >
                <DownloadSimpleIcon className="size-5" />
              </TooltipTrigger>
              <TooltipPopup>{t('common.download')}</TooltipPopup>
            </Tooltip>
            <DialogClose asChild>
              <Button variant="ghost" size="iconSm" roundness="full">
                <XIcon className="size-5" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>
        <div className="flex flex-1 items-center justify-center min-h-0 overflow-hidden bg-background-base p-4 md:p-6">
          <img
            src={attachment.url}
            alt={attachment.name}
            className="max-w-full max-h-[70vh] object-contain rounded-lg"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
