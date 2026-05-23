import type { PatientAttachment as ApiPatientAttachment } from '@/lib/convex/data/patient-attachments';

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
