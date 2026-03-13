import type { VisitListFilters } from './types';

function normalizeFilters(
  filters?: VisitListFilters
): VisitListFilters | undefined {
  if (!filters) return undefined;

  const normalized: Record<string, unknown> = {};
  const entries = Object.entries(filters).sort(([a], [b]) =>
    a.localeCompare(b)
  );

  for (const [key, value] of entries) {
    if (value !== undefined && value !== null && value !== '') {
      normalized[key] = value;
    }
  }

  return Object.keys(normalized).length > 0
    ? (normalized as VisitListFilters)
    : undefined;
}

export const keys = {
  all: ['visits'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (filters?: VisitListFilters) =>
    [...keys.lists(), normalizeFilters(filters)] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (visitId: string) => [...keys.details(), visitId] as const,

  toothHistory: () => [...keys.all, 'tooth-history'] as const,
  toothHistoryByPatient: (patientId: string) =>
    [...keys.toothHistory(), patientId] as const,

  punctuality: () => [...keys.all, 'punctuality'] as const,
  punctualityByPatient: (patientId: string) =>
    [...keys.punctuality(), patientId] as const,

  create: ['visits', 'create'] as const,
  update: ['visits', 'update'] as const,
  checkIn: ['visits', 'check-in'] as const,
  markNoShow: ['visits', 'mark-no-show'] as const,
  delete: ['visits', 'delete'] as const,

  addToothTreatment: ['visits', 'tooth-treatments', 'add'] as const,
  updateToothTreatment: ['visits', 'tooth-treatments', 'update'] as const,
  removeToothTreatment: ['visits', 'tooth-treatments', 'remove'] as const,

  syncInvoices: ['visits', 'sync-invoices'] as const,
  batchSync: ['visits', 'batch-sync'] as const
};

export const visitsKeys = keys;
