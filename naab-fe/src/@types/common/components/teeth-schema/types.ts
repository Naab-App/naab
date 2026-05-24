import type { TreatmentScope } from '@naab/shared/clinical';

export type ToothStatus = 'healthy' | 'warning' | 'danger';

export interface ToothData {
  toothNumber: number;
  status: ToothStatus;
  comment?: string;
  treatmentIds?: string[];
  sharedTreatmentIds?: string[];
}

export type TeethData = Record<number, ToothData>;

export interface ToothTreatmentCatalogItem {
  id: string;
  name: string;
  code?: string | null;
  color: string;
  scope?: TreatmentScope;
  isActive: boolean;
}

export type ToothTreatmentCatalogMap = Record<
  string,
  ToothTreatmentCatalogItem
>;
