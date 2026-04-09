import { useEffect, useRef } from 'react';
import { AttachmentCard } from './attachment-card';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import type {
  PatientAttachment,
  PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';

interface AttachmentsListProps {
  attachments: PatientAttachment[];
  patientAttachments: PatientAttachmentsHook;
  language: string;
  onAttachmentClick: (
    attachment: PatientAttachment,
    event: { shiftKey: boolean }
  ) => void;
  canDelete: boolean;
  isAttachmentSelected: (attachmentId: string) => boolean;
  onLoadMore: () => unknown;
  hasMore: boolean;
  isLoadingMore: boolean;
}

export function AttachmentsList(props: AttachmentsListProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!props.hasMore || props.isLoadingMore) {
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
          void props.onLoadMore();
        }
      },
      { rootMargin: '160px', threshold: 0 }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [
    props.attachments.length,
    props.hasMore,
    props.isLoadingMore,
    props.onLoadMore
  ]);

  return (
    <div className="grid gap-2">
      {props.attachments.map((attachment) => (
        <AttachmentCard
          key={attachment.id}
          attachment={attachment}
          patientAttachments={props.patientAttachments}
          language={props.language}
          onAttachmentClick={props.onAttachmentClick}
          canDelete={props.canDelete}
          isSelected={props.isAttachmentSelected(attachment.id)}
        />
      ))}
      {props.hasMore ? (
        <div ref={sentinelRef} className="h-3 w-full shrink-0" aria-hidden />
      ) : null}
      {props.isLoadingMore ? (
        <div className="flex justify-center py-3">
          <LoadingSpinner color="primary" size="xs" removePadding />
        </div>
      ) : null}
    </div>
  );
}
