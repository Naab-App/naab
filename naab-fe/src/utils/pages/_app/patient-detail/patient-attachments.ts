import type { PatientAttachment as ApiPatientAttachment } from '@/lib/convex/data/patient-attachments';
import type { TFunction } from 'i18next';
import { toast } from 'sonner';
import type {
  AttachmentType,
  PatientAttachment
} from '@/@types/pages/_app/patient-detail/patient-attachments';
import { isPdfFile } from '@/utils/common/pdf-preview';

export function getAttachmentType(contentType: string): AttachmentType {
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

export function mapPatientAttachments(
  attachments: ApiPatientAttachment[]
): PatientAttachment[] {
  return attachments.map((attachment) => ({
    ...attachment,
    name: attachment.filename,
    type: getAttachmentType(attachment.contentType),
    uploadedAt: attachment.createdAt
  }));
}

export function isPdfPatientAttachment(attachment: PatientAttachment): boolean {
  return isPdfFile(attachment.name, attachment.contentType);
}

export function getAttachmentTypeLabels(
  t: TFunction
): Record<AttachmentType, string> {
  return {
    image: t('patientDetail.attachments.types.image'),
    document: t('patientDetail.attachments.types.document'),
    xray: t('patientDetail.attachments.types.xray'),
    lab_result: t('patientDetail.attachments.types.labResult'),
    other: t('patientDetail.attachments.types.other')
  };
}

interface BulkDeleteResult {
  failedCount: number;
  succeededCount: number;
}

export function showBulkDeleteAttachmentsResultToast(
  t: TFunction,
  data: BulkDeleteResult
): void {
  if (data.failedCount === 0) {
    toast.success(
      t('patientDetail.attachments.bulkDeleteSuccess', {
        count: data.succeededCount
      })
    );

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
}
