import { useEffect, useRef } from 'react';
import type { AttachmentsSectionHook } from '@/hooks/pages/_app/patient-detail/attachments-section';

const LOAD_MORE_ROOT_MARGIN = '160px';

export interface AttachmentsListPropsHook {
  attachmentsSection: AttachmentsSectionHook;
}

export function useAttachmentsList(props: AttachmentsListPropsHook) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const patientAttachments = props.attachmentsSection.patientAttachments;
  const {
    attachments,
    hasNextAttachmentsPage,
    isFetchingNextAttachmentsPage,
    fetchNextAttachmentsPage
  } = patientAttachments;

  useEffect(() => {
    if (!hasNextAttachmentsPage || isFetchingNextAttachmentsPage) {
      return;
    }

    const node = sentinelRef.current;
    if (!node) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first?.isIntersecting) {
          void fetchNextAttachmentsPage();
        }
      },
      { rootMargin: LOAD_MORE_ROOT_MARGIN, threshold: 0 }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [
    attachments.length,
    fetchNextAttachmentsPage,
    hasNextAttachmentsPage,
    isFetchingNextAttachmentsPage
  ]);

  return {
    attachments,
    sentinelRef,
    hasMore: hasNextAttachmentsPage,
    isLoadingMore: isFetchingNextAttachmentsPage,
    language: props.attachmentsSection.language,
    patientAttachments,
    onAttachmentClick: props.attachmentsSection.handleAttachmentClick,
    canDelete: props.attachmentsSection.canDelete,
    isAttachmentSelected: props.attachmentsSection.isAttachmentSelected
  };
}
