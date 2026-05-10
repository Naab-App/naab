import type { PatientAttachment } from '@/hooks/pages/_app/patient-detail/patient-attachments';

export function getAttachmentPreviewSrc(
  attachment: Pick<PatientAttachment, 'thumbnailUrl' | 'url'>
) {
  return attachment.thumbnailUrl ?? attachment.url;
}
