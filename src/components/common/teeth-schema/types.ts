export type ToothStatus = 'healthy' | 'warning' | 'danger';

export interface ToothData {
  toothNumber: number;
  status: ToothStatus;
  comment?: string;
}

export type TeethData = Record<number, ToothData>;
