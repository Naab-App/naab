import type { PrescriptionMedicationResponse } from '@/lib/convex/data/prescriptions';

export interface PrescriptionPDFData {
  patientName: string;
  patientPhone?: string | null;
  patientAge?: number | null;
  patientGender?: string | null;
  dentistName: string;
  clinicName: string;
  clinicLogo?: string | null;
  clinicalDiagnosis?: string | null;
  notes?: string | null;
  status: string;
  medications: PrescriptionMedicationResponse[];
  prescriptionDate: Date;
}
