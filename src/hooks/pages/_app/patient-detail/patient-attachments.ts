import { useMemo, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { patientAttachments as patientAttachmentsApi } from '@/api/patient-attachments';
import { patientAttachmentsKeys } from '@/api/patient-attachments/keys';
import type {
  PatientAttachment as ApiPatientAttachment,
  PatientAttachmentListResponse
} from '@/api/patient-attachments/types';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';

export type AttachmentType =
  | 'image'
  | 'document'
  | 'xray'
  | 'lab_result'
  | 'other';

export interface PatientAttachment extends ApiPatientAttachment {
  name: string;
  type: AttachmentType;
  uploadedAt: string;
}

interface UsePatientAttachmentsOptions {
  patientDetail: PatientDetailHook;
}

export type PatientAttachmentsHook = ReturnType<typeof usePatientAttachments>;

function getAttachmentType(contentType: string): AttachmentType {
  if (contentType.startsWith('image/')) {
    return 'image';
  }
  if (contentType === 'application/pdf') {
    return 'document';
  }
  if (
    contentType.includes('word') ||
    contentType.includes('document') ||
    contentType.includes('excel') ||
    contentType.includes('spreadsheet')
  ) {
    return 'document';
  }
  return 'other';
}

export function usePatientAttachments(options: UsePatientAttachmentsOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const patientId = options.patientDetail.patient?.id;
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [pendingDeleteName, setPendingDeleteName] = useState<string | null>(
    null
  );

  const attachmentsQuery = patientAttachmentsApi.useGetPatientAttachments(
    { patientId: patientId ?? '' },
    { enabled: !!patientId }
  );

  const deleteAttachmentMutation =
    patientAttachmentsApi.useDeletePatientAttachment();

  const attachments = useMemo(() => {
    return attachmentsQuery.data?.data ?? [];
  }, [attachmentsQuery.data]);

  const typeLabels: Record<AttachmentType, string> = {
    image: t('patientDetail.attachments.types.image' as never),
    document: t('patientDetail.attachments.types.document' as never),
    xray: t('patientDetail.attachments.types.xray' as never),
    lab_result: t('patientDetail.attachments.types.labResult' as never),
    other: t('patientDetail.attachments.types.other' as never)
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileExtension = (filename: string): string => {
    const parts = filename.split('.');
    return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : '';
  };

  const handleUpload = async (_files: FileList) => {
    // Upload is now handled by the upload dialog
  };

  const handleDownload = (attachment: PatientAttachment) => {
    if (attachment.url) {
      window.open(attachment.url, '_blank');
    }
  };

  const requestDelete = (attachment: PatientAttachment) => {
    setPendingDeleteId(attachment.id);
    setPendingDeleteName(attachment.name);
  };

  const cancelDelete = () => {
    setPendingDeleteId(null);
    setPendingDeleteName(null);
  };

  const confirmDelete = async () => {
    if (!pendingDeleteId || !patientId) return;
    const previousData = queryClient.getQueryData(
      patientAttachmentsKeys.list({ patientId })
    );
    queryClient.setQueryData<PatientAttachmentListResponse>(
      patientAttachmentsKeys.list({ patientId }),
      (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.filter((att) => att.id !== pendingDeleteId)
        };
      }
    );
    try {
      await deleteAttachmentMutation.mutateAsync({
        attachmentId: pendingDeleteId,
        patientId
      });
      toast.success(t('patientDetail.attachments.deleteSuccess' as never));
    } catch {
      queryClient.setQueryData(
        patientAttachmentsKeys.list({ patientId }),
        previousData
      );
    } finally {
      cancelDelete();
    }
  };

  const getType = (attachment: ApiPatientAttachment): AttachmentType => {
    return getAttachmentType(attachment.contentType);
  };

  const mappedAttachments = useMemo((): PatientAttachment[] => {
    return attachments.map((att) => ({
      ...att,
      name: att.filename,
      type: getType(att),
      uploadedAt: att.createdAt
    }));
  }, [attachments]);

  return {
    attachments: mappedAttachments,
    isUploading: false,
    isLoading: attachmentsQuery.isLoading,
    isDeleteDialogOpen: !!pendingDeleteId,
    pendingDeleteName,
    isDeleting: deleteAttachmentMutation.isPending,
    typeLabels,
    formatFileSize,
    getFileExtension,
    handleUpload,
    handleDownload,
    requestDelete,
    confirmDelete,
    cancelDelete
  };
}
