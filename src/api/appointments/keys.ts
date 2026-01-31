import type { GetAppointmentsQueryParams } from './types';

export const appointmentsKeys = {
  all: ['appointments'] as const,
  lists: () => [...appointmentsKeys.all, 'list'] as const,
  list: (params?: GetAppointmentsQueryParams) =>
    [...appointmentsKeys.lists(), params] as const,
  details: () => [...appointmentsKeys.all, 'detail'] as const,
  detail: (appointmentId: string) =>
    [...appointmentsKeys.details(), appointmentId] as const,
  create: ['appointments', 'create'] as const,
  update: ['appointments', 'update'] as const,
  delete: ['appointments', 'delete'] as const,
  checkConflict: ['appointments', 'check-conflict'] as const
};
