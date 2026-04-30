import type { UseQueryOptions } from '@tanstack/react-query';
import type { PaginatedResponse } from '../common/api-helpers';

export interface TemplateMedicationResponse {
  id: string;
  templateId: string;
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

export interface PrescriptionTemplateResponse {
  id: string;
  name: string;
  organizationId: string;
  medications: TemplateMedicationResponse[];
  medicationCount: number;
  createdAt: string;
  updatedAt: string;
}

export type PrescriptionTemplateListResponse =
  PaginatedResponse<PrescriptionTemplateResponse>;

export interface PrescriptionTemplateListFilters {
  search?: string;
  filter?: string;
  page?: number;
  limit?: number;
  sortBy?:
    | 'createdAt'
    | 'duration'
    | 'dosage'
    | 'frequency'
    | 'name'
    | 'route'
    | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface TemplateMedicationInput {
  id?: string;
  drugName: string;
  dosage?: string | null;
  route?: string | null;
  frequency?: string | null;
  duration?: string | null;
  specialInstructions?: string | null;
  sortOrder?: number;
}

export interface CreatePrescriptionTemplateRequest {
  name: string;
  medications: TemplateMedicationInput[];
}

export interface UpdatePrescriptionTemplateRequest {
  name?: string;
  medications?: TemplateMedicationInput[];
}

export type PrescriptionTemplateQueryOptions<T> = Omit<
  UseQueryOptions<T>,
  'queryKey' | 'queryFn'
>;
