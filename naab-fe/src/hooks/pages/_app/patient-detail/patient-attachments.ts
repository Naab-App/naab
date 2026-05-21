import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PatientAttachment as ApiPatientAttachment } from '@/lib/convex/data/patient-attachments';
import { hooks as patientAttachmentsHooks } from '@/lib/convex/data/patient-attachments';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { formatLocalizedFileSize } from '@/utils/common/file-size';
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

export function usePatientAttachments(props: PatientAttachmentsPropsHook) {
  const { t } = useTranslation();
  const patientId = props.patientDetail.patientId;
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
  const fetchNextAttachmentsPageRef = useRef(attachmentsQuery.fetchNextPage);

  useEffect(() => {
    fetchNextAttachmentsPageRef.current = attachmentsQuery.fetchNextPage;
  }, [attachmentsQuery.fetchNextPage]);

  const fetchNextAttachmentsPage = useCallback(
    () => fetchNextAttachmentsPageRef.current(),
    []
  );

  const deleteAttachmentMutation =
    patientAttachmentsHooks.useDeletePatientAttachment();
  const deleteAttachment = deleteAttachmentMutation.mutate;

  const bulkDeleteAttachmentsMutation =
    patientAttachmentsHooks.useBulkDeletePatientAttachments();
  const bulkDeleteAttachmentsRequest = bulkDeleteAttachmentsMutation.mutate;

  const attachments = useMemo(() => {
    return attachmentsQuery.data?.pages.flatMap((page) => page.data) ?? [];
  }, [attachmentsQuery.data]);

  const typeLabels: Record<AttachmentType, string> = useMemo(
    () => ({
      image: t('patientDetail.attachments.types.image'),
      document: t('patientDetail.attachments.types.document'),
      xray: t('patientDetail.attachments.types.xray'),
      lab_result: t('patientDetail.attachments.types.labResult'),
      other: t('patientDetail.attachments.types.other')
    }),
    [t]
  );

  const getFileExtension = useCallback((filename: string): string => {
    const parts = filename.split('.');

    return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : '';
  }, []);

  const handleUpload = useCallback(async (_files: FileList) => {}, []);

  const handlePreviewPdf = useCallback(
    async (attachment: PatientAttachment) => {
      if (!attachment.url || !isPdfAttachment(attachment)) return;

      try {
        await printPdfFromUrl(attachment.url);
      } catch {
        toast.error(t('patientDetail.attachments.previewFailed'));
      }
    },
    [t]
  );

  const requestDelete = useCallback((attachment: PatientAttachment) => {
    setPendingDeleteId(attachment.id);
    setPendingDeleteName(attachment.name);
  }, []);

  const cancelDelete = useCallback(() => {
    setPendingDeleteId(null);
    setPendingDeleteName(null);
  }, []);

  const confirmDelete = useCallback(() => {
    if (!pendingDeleteId || !patientId) return;
    const attachmentId = pendingDeleteId;
    cancelDelete();
    deleteAttachment(attachmentId, {
      onSuccess: () => {
        void toast.success(t('patientDetail.attachments.deleteSuccess'));
      },
      onError: () => {
        void toast.error(t('patientDetail.attachments.deleteFailed'));
      }
    });
  }, [cancelDelete, deleteAttachment, patientId, pendingDeleteId, t]);

  const bulkDeleteAttachments = useCallback(
    (attachmentIds: string[], callbacks?: { onSuccess?: () => void }) => {
      if (!patientId || attachmentIds.length === 0) return;
      bulkDeleteAttachmentsRequest(
        { attachmentIds },
        {
          onSuccess: (data) => {
            if (data.failedCount === 0) {
              toast.success(
                t('patientDetail.attachments.bulkDeleteSuccess', {
                  count: data.succeededCount
                })
              );
              callbacks?.onSuccess?.();
              return;
            }
            if (data.succeededCount === 0) {
              toast.error(
                t('patientDetail.attachments.bulkDeleteFailed', {
                  count: data.failedCount
                })
              );
              return;
            }
            toast.warning(
              t('patientDetail.attachments.bulkDeletePartialSuccess', {
                deleted: t(
                  'patientDetail.attachments.bulkDeletePartialDeleted',
                  { count: data.succeededCount }
                ),
                failed: t(
                  'patientDetail.attachments.bulkDeletePartialFailed',
                  { count: data.failedCount }
                )
              })
            );
            callbacks?.onSuccess?.();
          }
        }
      );
    },
    [bulkDeleteAttachmentsRequest, patientId, t]
  );

  const mappedAttachments = useMemo((): PatientAttachment[] => {
    return attachments.map((att: ApiPatientAttachment) => ({
      ...att,
      name: att.filename,
      type: getAttachmentType(att.contentType),
      uploadedAt: att.createdAt
    }));
  }, [attachments]);

  const formatFileSize = useCallback(
    (bytes: number) =>
      formatLocalizedFileSize(bytes, t, { trimTrailingZeros: false }),
    [t]
  );

  return useMemo(
    () => ({
      attachments: mappedAttachments,
      isUploading: false,
      isLoading: attachmentsQuery.isLoading,
      fetchNextAttachmentsPage,
      hasNextAttachmentsPage: attachmentsQuery.hasNextPage ?? false,
      isFetchingNextAttachmentsPage: attachmentsQuery.isLoadingNextPage,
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
    }),
    [
      attachmentsQuery.hasNextPage,
      attachmentsQuery.isLoading,
      attachmentsQuery.isLoadingNextPage,
      bulkDeleteAttachments,
      bulkDeleteAttachmentsMutation.isPending,
      cancelDelete,
      confirmDelete,
      fetchNextAttachmentsPage,
      formatFileSize,
      getFileExtension,
      handlePreviewPdf,
      handleUpload,
      mappedAttachments,
      pendingDeleteId,
      pendingDeleteName,
      requestDelete,
      typeLabels
    ]
  );
}
