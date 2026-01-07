import { useTranslation } from 'react-i18next';

import FileUpload from '@/components/kokonutui/file-upload';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import type { UploadAttachmentsDialogHook } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';

interface UploadAttachmentsDialogProps {
  uploadAttachmentsDialog: UploadAttachmentsDialogHook;
}

interface UploadAttachmentsDialogComponentProps {
  props: UploadAttachmentsDialogProps;
}

export function UploadAttachmentsDialog(
  componentProps: UploadAttachmentsDialogComponentProps
) {
  const props = componentProps.props;
  const { t } = useTranslation();

  return (
    <Dialog
      open={props.uploadAttachmentsDialog.isOpen}
      onOpenChange={props.uploadAttachmentsDialog.handleOpenChange}
    >
      <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden" showCloseButton>
        <div className="p-6">
          <FileUpload
            onUploadSuccess={props.uploadAttachmentsDialog.handleUploadSuccess}
            acceptedFileTypes={props.uploadAttachmentsDialog.acceptedFileTypes}
            maxFileSize={props.uploadAttachmentsDialog.maxFileSize}
            validateFile={props.uploadAttachmentsDialog.validateFile}
            uploadDelay={0}
            className="max-w-none"
          />
          {!props.uploadAttachmentsDialog.isStorageEnabled && (
            <p className="mt-3 text-sm text-text-tertiary text-center">
              {t('patientDetail.uploadAttachmentsDialog.storageDisabled')}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
