import type { PrescriptionMedicationResponse } from '@/lib/convex/data/prescriptions';

export interface PrescriptionPDFLabels {
  documentType: string;
  prescription: string;
  issueDate: string;
  patient: string;
  prescribingDentist: string;
  clinicalDiagnosis: string;
  drugName: string;
  dosage: string;
  route: string;
  frequency: string;
  duration: string;
  instructions: string;
  additionalNotes: string;
  footerNote: string;
  signatureLabel: string;
}

export interface PrescriptionPDFData {
  language: string;
  labels: PrescriptionPDFLabels;
  patientName: string;
  patientPhone?: string | null;
  patientAge?: number | null;
  patientGender?: string | null;
  patientInfo?: string | null;
  dentistName: string;
  clinicName: string;
  clinicLogo?: string | null;
  clinicalDiagnosis?: string | null;
  notes?: string | null;
  status: string;
  medicationCountLabel: string;
  medications: PrescriptionMedicationResponse[];
  prescriptionDate: Date;
}
