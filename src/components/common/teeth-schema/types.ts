export type ToothStatus = 'healthy' | 'warning' | 'danger';

export interface ToothData {
  toothNumber: number;
  status: ToothStatus;
  comment?: string;
  treatmentIds?: string[];
}

export type TeethData = Record<number, ToothData>;

export interface ToothTreatmentCatalogItem {
  id: string;
  name: string;
  code?: string | null;
  color: string;
  isActive: boolean;
}

export type ToothTreatmentCatalogMap = Record<
  string,
  ToothTreatmentCatalogItem
>;
