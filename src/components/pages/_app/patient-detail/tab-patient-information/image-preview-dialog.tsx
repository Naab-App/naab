import { DownloadSimpleIcon, XIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Dialog,
  DialogClose,
  DialogContent
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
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

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 border-0 bg-transparent shadow-none md:max-w-[90vw] md:max-h-[90vh] w-auto"
      >
        <div className="relative flex flex-col items-center">
          <div className="absolute top-3 end-3 z-10 flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="size-9 p-0 rounded-full bg-black/50 hover:bg-black/70 text-white border-0 backdrop-blur-sm"
              onClick={() =>
                props.patientAttachments.handleDownload(attachment)
              }
            >
              <DownloadSimpleIcon className="size-5" weight="bold" />
            </Button>
            <DialogClose asChild>
              <Button
                variant="secondary"
                size="sm"
                className="size-9 p-0 rounded-full bg-black/50 hover:bg-black/70 text-white border-0 backdrop-blur-sm"
              >
                <XIcon className="size-5" weight="bold" />
              </Button>
            </DialogClose>
          </div>
          <div className="relative max-w-[90vw] max-h-[85vh] overflow-hidden rounded-2xl">
            <img
              src={attachment.url}
              alt={attachment.name}
              className="max-w-full max-h-[85vh] object-contain rounded-2xl"
            />
          </div>
          <div className="absolute bottom-0 inset-x-0 bg-linear-to-t from-black/70 to-transparent p-4 pt-12 rounded-b-2xl">
            <TruncateText as="p" className="text-white text-sm font-medium">
              {attachment.name}
            </TruncateText>
            <p className="text-white/70 text-xs">
              {props.patientAttachments.formatFileSize(attachment.size)}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
