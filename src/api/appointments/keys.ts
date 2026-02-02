import type { GetAppointmentsQueryParams } from './types';

export const keys = {
  all: ['appointments'] as const,
  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetAppointmentsQueryParams) =>
    [...keys.lists(), params] as const,
  details: () => [...keys.all, 'detail'] as const,
  detail: (appointmentId: string) =>
    [...keys.details(), appointmentId] as const,
  create: ['appointments', 'create'] as const,
  update: ['appointments', 'update'] as const,
  delete: ['appointments', 'delete'] as const,
  checkConflict: ['appointments', 'check-conflict'] as const
};

export const appointmentsKeys = keys;
