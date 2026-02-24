import { useMemo, useState } from 'react';
import { api } from '@/api';
import type { PatientAttachment as ApiPatientAttachment } from '@/api/patient-attachments/types';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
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
  enabled?: boolean;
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
  const patientId = options.patientDetail.patient?.id;
  const isEnabled = options.enabled ?? true;
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [pendingDeleteName, setPendingDeleteName] = useState<string | null>(
    null
  );

  const attachmentsQuery =
    api.patientAttachments.hooks.useGetPatientAttachments(
      { patientId: patientId ?? '' },
      { enabled: !!patientId && isEnabled }
    );

  const deleteAttachmentMutation =
    api.patientAttachments.hooks.useDeletePatientAttachment();

  const attachments = useMemo(() => {
    return attachmentsQuery.data?.data ?? [];
  }, [attachmentsQuery.data]);

  const typeLabels: Record<AttachmentType, string> = {
    image: t('patientDetail.attachments.types.image'),
    document: t('patientDetail.attachments.types.document'),
    xray: t('patientDetail.attachments.types.xray'),
    lab_result: t('patientDetail.attachments.types.labResult'),
    other: t('patientDetail.attachments.types.other')
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} ${t('common.fileSize.B')}`;
    if (bytes < 1024 * 1024)
      return `${(bytes / 1024).toFixed(1)} ${t('common.fileSize.KB')}`;

    return `${(bytes / (1024 * 1024)).toFixed(1)} ${t('common.fileSize.MB')}`;
  };

  const getFileExtension = (filename: string): string => {
    const parts = filename.split('.');

    return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : '';
  };

  const handleUpload = async (_files: FileList) => {};

  const handleDownload = async (attachment: PatientAttachment) => {
    if (!attachment.url) return;
    try {
      const response = await fetch(attachment.url);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      toast.error(t('patientDetail.attachments.downloadFailed'));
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

  const confirmDelete = () => {
    if (!pendingDeleteId || !patientId) return;
    const attachmentId = pendingDeleteId;
    cancelDelete();
    deleteAttachmentMutation.mutate(
      { attachmentId, patientId },
      {
        onSuccess: () =>
          toast.success(t('patientDetail.attachments.deleteSuccess')),
        onError: () => toast.error(t('patientDetail.attachments.deleteFailed'))
      }
    );
  };

  const mappedAttachments = useMemo((): PatientAttachment[] => {
    return attachments.map((att: ApiPatientAttachment) => ({
      ...att,
      name: att.filename,
      type: getAttachmentType(att.contentType),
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
