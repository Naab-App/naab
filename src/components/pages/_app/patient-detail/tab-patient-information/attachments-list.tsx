import { AttachmentCard } from './attachment-card';
import type {
  PatientAttachment,
  PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';

interface AttachmentsListProps {
  attachments: PatientAttachment[];
  patientAttachments: PatientAttachmentsHook;
  language: string;
  onAttachmentClick: (attachment: PatientAttachment) => void;
  canDelete: boolean;
}

export function AttachmentsList(props: AttachmentsListProps) {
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
        />
      ))}
    </div>
  );
}
