import { useMemo, useState } from 'react';
import type { PatientAttachment as ApiPatientAttachment } from '@/lib/convex/api';
import { hooks as patientAttachmentsHooks } from '@/lib/convex/data/patient-attachments';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { isPdfFile, printPdfFromUrl } from '@/utils/common/pdf-preview';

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

interface PatientAttachmentsPropsHook {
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

function isPdfAttachment(attachment: PatientAttachment): boolean {
  return isPdfFile(attachment.name, attachment.contentType);
}

export function usePatientAttachments(props:PatientAttachmentsPropsHook) {
  const { t } = useTranslation();
  const patientId = props.patientDetail.patient?.id;
  const isEnabled = props.enabled ?? true;
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [pendingDeleteName, setPendingDeleteName] = useState<string | null>(
    null
  );

  const attachmentsQuery =
    patientAttachmentsHooks.useInfinitePatientAttachments(
      { patientId: patientId ?? '' },
      { enabled: !!patientId && isEnabled }
    );

  const deleteAttachmentMutation =
    patientAttachmentsHooks.useDeletePatientAttachment();

  const bulkDeleteAttachmentsMutation =
    patientAttachmentsHooks.useBulkDeletePatientAttachments();

  const attachments = useMemo(() => {
    return attachmentsQuery.data?.pages.flatMap((page) => page.data) ?? [];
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

  const handlePreviewPdf = async (attachment: PatientAttachment) => {
    if (!attachment.url || !isPdfAttachment(attachment)) return;

    try {
      await printPdfFromUrl(attachment.url);
    } catch {
      toast.error(t('patientDetail.attachments.previewFailed'));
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
        onSuccess: () => {
          void toast.success(t('patientDetail.attachments.deleteSuccess'));
        },
        onError: () => {
          void toast.error(t('patientDetail.attachments.deleteFailed'));
        }
      }
    );
  };

  const bulkDeleteAttachments = (
    attachmentIds: string[],
    callbacks?: { onSuccess?: () => void }
  ) => {
    if (!patientId || attachmentIds.length === 0) return;
    bulkDeleteAttachmentsMutation.mutate(
      { patientId, attachmentIds },
      {
        onSuccess: (data) => {
          toast.success(
            t('patientDetail.attachments.bulkDeleteSuccess', {
              count: data.deletedCount
            })
          );
          callbacks?.onSuccess?.();
        },
        onError: () =>
          toast.error(t('patientDetail.attachments.bulkDeleteFailed'))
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
    isLoading: attachmentsQuery.isPending,
    fetchNextAttachmentsPage: attachmentsQuery.fetchNextPage,
    hasNextAttachmentsPage: attachmentsQuery.hasNextPage ?? false,
    isFetchingNextAttachmentsPage: attachmentsQuery.isFetchingNextPage,
    isDeleteDialogOpen: !!pendingDeleteId,
    pendingDeleteName,
    bulkDeleteAttachments,
    isBulkDeleting: bulkDeleteAttachmentsMutation.isPending,
    typeLabels,
    formatFileSize,
    getFileExtension,
    handleUpload,
    handlePreviewPdf,
    requestDelete,
    confirmDelete,
    cancelDelete
  };
}
