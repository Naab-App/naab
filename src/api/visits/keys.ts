import type {
  GetVisitsByDateParams,
  GetVisitsByDateRangeParams,
  GetVisitsQueryParams
} from './types';

export const keys = {
  all: ['visits'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetVisitsQueryParams) => [...keys.lists(), params] as const,

  byDateRange: () => [...keys.all, 'by-date-range'] as const,
  byDateRangeParams: (params: GetVisitsByDateRangeParams) =>
    [...keys.byDateRange(), params] as const,

  byDate: () => [...keys.all, 'by-date'] as const,
  byDateParams: (params: GetVisitsByDateParams) =>
    [...keys.byDate(), params] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (visitId: string) => [...keys.details(), visitId] as const,

  toothHistory: () => [...keys.all, 'tooth-history'] as const,
  toothHistoryByPatient: (patientId: string) =>
    [...keys.toothHistory(), patientId] as const,

  create: ['visits', 'create'] as const,
  update: ['visits', 'update'] as const,
  delete: ['visits', 'delete'] as const,

  addToothTreatment: ['visits', 'tooth-treatments', 'add'] as const,
  updateToothTreatment: ['visits', 'tooth-treatments', 'update'] as const,
  removeToothTreatment: ['visits', 'tooth-treatments', 'remove'] as const,

  syncInvoices: ['visits', 'sync-invoices'] as const,
  batchSync: ['visits', 'batch-sync'] as const
};

export const visitsKeys = keys;
