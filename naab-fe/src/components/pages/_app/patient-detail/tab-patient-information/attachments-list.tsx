import { AttachmentCard } from './attachment-card';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import type { AttachmentsSectionHook } from '@/hooks/pages/_app/patient-detail/attachments-section';
import { useAttachmentsList } from '@/hooks/pages/_app/patient-detail/tab-patient-information/attachments-list';

interface AttachmentsListProps {
  attachmentsSection: AttachmentsSectionHook;
}

export function AttachmentsList(props: AttachmentsListProps) {
  const attachmentsList = useAttachmentsList(props);

  return (
    <div className="grid gap-2">
      {attachmentsList.attachments.map((attachment) => (
        <AttachmentCard
          key={attachment.id}
          attachment={attachment}
          patientAttachments={attachmentsList.patientAttachments}
          language={attachmentsList.language}
          onAttachmentClick={attachmentsList.onAttachmentClick}
          canDelete={attachmentsList.canDelete}
          isSelected={attachmentsList.isAttachmentSelected(attachment.id)}
        />
      ))}
      {attachmentsList.hasMore ? (
        <div
          ref={attachmentsList.sentinelRef}
          className="h-3 w-full shrink-0"
        />
      ) : null}
      {attachmentsList.isLoadingMore ? (
        <div className="flex justify-center py-3">
          <LoadingSpinner color="primary" size="xs" removePadding />
        </div>
      ) : null}
    </div>
  );
}
