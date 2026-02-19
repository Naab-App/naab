import type { UseQueryOptions } from '@tanstack/react-query';
import type { PaginatedResponse } from '../common/api-helpers';

export type PrescriptionStatus = 'active' | 'completed' | 'cancelled';

export interface PrescriptionMedicationResponse {
  id: string;
  medicineId: string;
  prescriptionId?: string;
  drugName: string;
  dosage?: string | null;
  route?: string | null;
  frequency?: string | null;
  duration?: string | null;
  specialInstructions?: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionResponse {
  id: string;
  patientId: string;
  dentistId: string;
  organizationId: string;
  clinicalDiagnosis?: string | null;
  status: PrescriptionStatus;
  notes?: string | null;
  dentistName?: string | null;
  medications: PrescriptionMedicationResponse[];
  medicationCount: number;
  createdAt: string;
  updatedAt: string;
}

export type PrescriptionListResponse = PaginatedResponse<PrescriptionResponse>;

export interface PrescriptionListFilters {
  patientId?: string;
  status?: PrescriptionStatus;
  search?: string;
  filter?: string;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export interface MedicationInput {
  id?: string;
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
  medications: MedicationInput[];
}

export interface UpdatePrescriptionRequest {
  clinicalDiagnosis?: string | null;
  notes?: string | null;
  status?: PrescriptionStatus;
  medications?: MedicationInput[];
}

export type PrescriptionsQueryOptions<T> = Omit<
  UseQueryOptions<T>,
  'queryKey' | 'queryFn'
>;


