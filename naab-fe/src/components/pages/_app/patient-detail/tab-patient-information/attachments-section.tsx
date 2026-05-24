import { AttachmentEmptyState } from './attachment-empty-state';
import { AttachmentsList } from './attachments-list';
import type { AttachmentsSectionHook } from '@/hooks/pages/_app/patient-detail/attachments-section';

interface AttachmentsSectionProps {
  attachmentsSection: AttachmentsSectionHook;
  onUploadClick: () => void;
}

export function AttachmentsSection(props: AttachmentsSectionProps) {
  if (!props.attachmentsSection.canView) {
    return null;
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {props.attachmentsSection.hasAttachments ? (
        <AttachmentsList attachmentsSection={props.attachmentsSection} />
      ) : (
        <AttachmentEmptyState
          onUploadClick={props.onUploadClick}
          canUpload={props.attachmentsSection.canUpload}
          isStorageFull={props.attachmentsSection.isStorageFull}
          storageMessage={props.attachmentsSection.storageMessage}
        />
      )}
    </div>
  );
}
