import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { TFunction } from 'i18next';
import type { PatientAttachment as ApiPatientAttachment } from '@/lib/convex/data/patient-attachments';
import { hooks as patientAttachmentsHooks } from '@/lib/convex/data/patient-attachments';
import type { BulkDeletePatientAttachmentsResponse } from '@/lib/convex/data/patient-attachments/types';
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

export function isImageAttachmentType(type: AttachmentType): boolean {
  return type === 'image' || type === 'xray';
}

export interface PatientAttachment extends ApiPatientAttachment {
  name: string;
  type: AttachmentType;
  uploadedAt: string;
}

interface PatientAttachmentsPropsHook {
  patientDetail: PatientDetailHook;
  enabled?: boolean;
}

interface PendingDelete {
  id: string;
  name: string;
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

function mapApiAttachment(att: ApiPatientAttachment): PatientAttachment {
  return {
    ...att,
    name: att.filename,
    type: getAttachmentType(att.contentType),
    uploadedAt: att.createdAt
  };
}

function notifyBulkDeleteResult(
  t: TFunction,
  data: BulkDeletePatientAttachmentsResponse,
  onSuccess?: () => void
): void {
  if (data.failedCount === 0) {
    toast.success(
      t('patientDetail.attachments.bulkDeleteSuccess', {
        count: data.succeededCount
      })
    );
    onSuccess?.();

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
      deleted: t('patientDetail.attachments.bulkDeletePartialDeleted', {
        count: data.succeededCount
      }),
      failed: t('patientDetail.attachments.bulkDeletePartialFailed', {
        count: data.failedCount
      })
    })
  );
  onSuccess?.();
}

export function usePatientAttachments(props: PatientAttachmentsPropsHook) {
  const { t } = useTranslation();
  const patientId = props.patientDetail.patientId;
  const isEnabled = props.enabled ?? true;
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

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
  const bulkDeleteAttachmentsMutation =
    patientAttachmentsHooks.useBulkDeletePatientAttachments();

  const attachments = useMemo((): PatientAttachment[] => {
    const rows =
      attachmentsQuery.data?.pages.flatMap((page) => page.data) ?? [];

    return rows.map(mapApiAttachment);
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

  const handlePreviewPdf = useCallback(
    async (attachment: PatientAttachment) => {
      if (
        !attachment.url ||
        !isPdfFile(attachment.name, attachment.contentType)
      ) {
        return;
      }

      try {
        await printPdfFromUrl(attachment.url);
      } catch {
        toast.error(t('patientDetail.attachments.previewFailed'));
      }
    },
    [t]
  );

  const requestDelete = useCallback((attachment: PatientAttachment) => {
    setPendingDelete({ id: attachment.id, name: attachment.name });
  }, []);

  const cancelDelete = useCallback(() => {
    setPendingDelete(null);
  }, []);

  const confirmDelete = useCallback(() => {
    if (!pendingDelete || !patientId) return;
    const attachmentId = pendingDelete.id;
    setPendingDelete(null);
    deleteAttachmentMutation.mutate(attachmentId, {
      onSuccess: () => {
        void toast.success(t('patientDetail.attachments.deleteSuccess'));
      },
      onError: () => {
        void toast.error(t('patientDetail.attachments.deleteFailed'));
      }
    });
  }, [deleteAttachmentMutation, patientId, pendingDelete, t]);

  const bulkDeleteAttachments = useCallback(
    (attachmentIds: string[], callbacks?: { onSuccess?: () => void }) => {
      if (!patientId || attachmentIds.length === 0) return;
      bulkDeleteAttachmentsMutation.mutate(
        { attachmentIds },
        {
          onSuccess: (data) => {
            notifyBulkDeleteResult(t, data, callbacks?.onSuccess);
          }
        }
      );
    },
    [bulkDeleteAttachmentsMutation, patientId, t]
  );

  const formatFileSize = useCallback(
    (bytes: number) =>
      formatLocalizedFileSize(bytes, t, { trimTrailingZeros: false }),
    [t]
  );

  return useMemo(
    () => ({
      attachments,
      isLoading: attachmentsQuery.isLoading,
      fetchNextAttachmentsPage,
      hasNextAttachmentsPage: attachmentsQuery.hasNextPage ?? false,
      isFetchingNextAttachmentsPage: attachmentsQuery.isLoadingNextPage,
      isDeleteDialogOpen: pendingDelete !== null,
      pendingDeleteName: pendingDelete?.name ?? null,
      bulkDeleteAttachments,
      isBulkDeleting: bulkDeleteAttachmentsMutation.isPending,
      typeLabels,
      formatFileSize,
      handlePreviewPdf,
      requestDelete,
      confirmDelete,
      cancelDelete
    }),
    [
      attachments,
      attachmentsQuery.hasNextPage,
      attachmentsQuery.isLoading,
      attachmentsQuery.isLoadingNextPage,
      bulkDeleteAttachments,
      bulkDeleteAttachmentsMutation.isPending,
      cancelDelete,
      confirmDelete,
      fetchNextAttachmentsPage,
      formatFileSize,
      handlePreviewPdf,
      pendingDelete,
      requestDelete,
      typeLabels
    ]
  );
}
