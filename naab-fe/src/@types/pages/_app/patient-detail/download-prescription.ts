import type { PrescriptionResponse } from '@/lib/convex/data/prescriptions';

export interface DownloadPrescriptionOptions {
  prescription: PrescriptionResponse;
  patientName: string;
  patientPhone?: string | null;
  patientAge?: number | null;
  patientGender?: string | null;
}
