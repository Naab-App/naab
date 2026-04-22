import type { UseQueryOptions } from '@tanstack/react-query';

export interface GetPrescriptionsFilters {
  patientId: string;
}

export type PrescriptionStatus = 'active' | 'cancelled' | 'completed';

export interface PrescriptionMedicationResponse {
  id: string;
  medicineId: string;
  drugName: string;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionResponse {
  id: string;
  patientId: string;
  dentistId: string;
  organizationId: string;
  clinicalDiagnosis: string | null;
  status: PrescriptionStatus;
  notes: string | null;
  dentistName: string;
  medications: PrescriptionMedicationResponse[];
  medicationCount: number;
  createdAt: string;
  updatedAt: string;
}

export type PrescriptionListResponse = { data: PrescriptionResponse[] };

export interface CreatePrescriptionMedicationInput {
  drugName: string;
  dosage?: string | null;
  route?: string | null;
  frequency?: string | null;
  duration?: string | null;
  specialInstructions?: string | null;
  sortOrder?: number;
}

export interface CreatePrescriptionRequest {
  patientId: string;
  clinicalDiagnosis?: string | null;
  notes?: string | null;
  medications: CreatePrescriptionMedicationInput[];
}

export interface UpdatePrescriptionRequest {
  clinicalDiagnosis?: string | null;
  notes?: string | null;
  medications?: CreatePrescriptionMedicationInput[];
}

export type MedicationInput = CreatePrescriptionMedicationInput;

export type PrescriptionsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryKey' | 'queryFn'
>;

export interface DeletePrescriptionResponse {
  success: true;
}
