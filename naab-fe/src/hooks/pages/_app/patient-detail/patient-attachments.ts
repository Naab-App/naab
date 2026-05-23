import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { hooks as patientAttachmentsHooks } from '@/lib/convex/data/patient-attachments';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { PatientAttachment } from '@/@types/pages/_app/patient-detail/patient-attachments';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { formatLocalizedFileSize } from '@/utils/common/file-size';
import { printPdfFromUrl } from '@/utils/common/pdf-preview';
import {
  getAttachmentTypeLabels,
  isPdfPatientAttachment,
  mapPatientAttachments,
  showBulkDeleteAttachmentsResultToast
} from '@/utils/pages/_app/patient-detail/patient-attachments';

export type {
  AttachmentType,
  PatientAttachment
} from '@/@types/pages/_app/patient-detail/patient-attachments';

interface PatientAttachmentsPropsHook {
  patientDetail: PatientDetailHook;
  enabled?: boolean;
}

export type PatientAttachmentsHook = ReturnType<typeof usePatientAttachments>;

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

  const typeLabels = useMemo(() => getAttachmentTypeLabels(t), [t]);

  const handlePreviewPdf = useCallback(
    async (attachment: PatientAttachment) => {
      if (!attachment.url || !isPdfPatientAttachment(attachment)) return;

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
            showBulkDeleteAttachmentsResultToast(t, data);
            if (data.failedCount === 0 || data.succeededCount > 0) {
              callbacks?.onSuccess?.();
            }
          }
        }
      );
    },
    [bulkDeleteAttachmentsRequest, patientId, t]
  );

  const mappedAttachments = useMemo(
    () => mapPatientAttachments(attachments),
    [attachments]
  );

  const formatFileSize = useCallback(
    (bytes: number) =>
      formatLocalizedFileSize(bytes, t, { trimTrailingZeros: false }),
    [t]
  );

  return useMemo(
    () => ({
      attachments: mappedAttachments,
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
      handlePreviewPdf,
      mappedAttachments,
      pendingDeleteId,
      pendingDeleteName,
      requestDelete,
      typeLabels
    ]
  );
}
