import type { TFunction } from 'i18next';
import { toast } from 'sonner';
import type { FileValidationError } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog/validate-file';
import { resolveLocalizedMessage } from '@/utils/common/localized-message';

export interface PartitionedFileSelection {
  validFiles: File[];
  errorMessages: string[];
}

interface PartitionSelectedFilesOptions {
  files: FileList | File[];
  hasDirectories: boolean;
  validateFile: (file: File) => FileValidationError | null;
  t: TFunction;
}

export function partitionSelectedFiles(
  options: PartitionSelectedFilesOptions
): PartitionedFileSelection {
  const fileArray = Array.from(options.files);
  const validFiles: File[] = [];
  const errorMessages = new Set<string>();

  if (options.hasDirectories) {
    errorMessages.add(
      options.t('patientDetail.uploadAttachmentsDialog.folderNotSupported')
    );
  }

  for (const file of fileArray) {
    const validationError = options.validateFile(file);
    if (validationError) {
      if (
        options.hasDirectories &&
        validationError.code === 'INVALID_FILE_TYPE'
      ) {
        continue;
      }
      errorMessages.add(
        resolveLocalizedMessage(options.t, validationError.message)
      );
    } else {
      validFiles.push(file);
    }
  }

  return {
    validFiles,
    errorMessages: Array.from(errorMessages)
  };
}

export function toastPartitionErrors(errorMessages: string[]) {
  errorMessages.forEach((message) => {
    toast.error(message);
  });
}
