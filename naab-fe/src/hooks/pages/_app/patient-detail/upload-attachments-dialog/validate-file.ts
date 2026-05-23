import type { LocalizedMessage } from '@/utils/common/localized-message';
import { MAX_FILE_SIZE } from '@naab/shared/uploads';
import type { TFunction } from 'i18next';
import { formatBytesAsMbLabel } from '@/utils/common/format-file-size';
import { isPatientAttachmentFile } from '@/utils/common/patient-attachment-upload';

export interface FileValidationError {
  message: LocalizedMessage;
  code: 'INVALID_FILE_TYPE' | 'FILE_TOO_LARGE';
}

export function validatePatientAttachmentFile(
  file: File,
  maxFileSize: number,
  t: TFunction
): FileValidationError | null {
  if (!isPatientAttachmentFile(file)) {
    return {
      message: {
        key: 'patientDetail.uploadAttachmentsDialog.invalidFileType',
        fallback: t('patientDetail.uploadAttachmentsDialog.invalidFileType')
      },
      code: 'INVALID_FILE_TYPE'
    };
  }

  const maxSizeLabel = formatBytesAsMbLabel(maxFileSize);

  if (file.size > maxFileSize) {
    return {
      message: {
        key: 'patientDetail.uploadAttachmentsDialog.fileTooLarge',
        values: {
          size: maxSizeLabel
        },
        fallback: t('patientDetail.uploadAttachmentsDialog.fileTooLarge', {
          size: maxSizeLabel
        })
      },
      code: 'FILE_TOO_LARGE'
    };
  }

  return null;
}

export function resolveMaxFileSize(
  configuredMaxFileSize: number | undefined
): number {
  return configuredMaxFileSize ?? MAX_FILE_SIZE;
}

function getContentType(file: File): string {
  return file.type || 'application/octet-stream';
}

export { getContentType };
