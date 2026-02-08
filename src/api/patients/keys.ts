import type {
  GetPatientAppointmentsQueryParams,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  GetToothHistoryQueryParams
} from './types';

export const keys = {
  all: ['patients'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetPatientsQueryParams) =>
    [...keys.lists(), params] as const,

  summaries: () => [...keys.all, 'summary'] as const,
  summary: (params?: GetPatientsSummaryQueryParams) =>
    [...keys.summaries(), params] as const,

  infiniteSummaries: () => [...keys.all, 'infinite-summary'] as const,
  infiniteSummary: (search?: string) =>
    [...keys.infiniteSummaries(), { search }] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (patientId: string) =>
    [...keys.details(), patientId] as const,

  dentists: () => [...keys.all, 'dentists'] as const,
  patientDentists: (patientId: string) =>
    [...keys.dentists(), patientId] as const,

  appointments: () => [...keys.all, 'appointments'] as const,
  appointmentLists: () => [...keys.appointments(), 'list'] as const,
  appointmentList: (
    patientId: string,
    params?: GetPatientAppointmentsQueryParams
  ) => [...keys.appointmentLists(), patientId, params] as const,

  toothHistory: () => [...keys.all, 'tooth-history'] as const,
  patientToothHistory: (
    patientId: string,
    params?: GetToothHistoryQueryParams
  ) => [...keys.toothHistory(), patientId, params] as const,

  create: ['patients', 'create'] as const,
  update: ['patients', 'update'] as const,
  delete: ['patients', 'delete'] as const,
  restore: ['patients', 'restore'] as const,
  appointmentCreate: ['patients', 'appointments', 'create'] as const,
  appointmentUpdate: ['patients', 'appointments', 'update'] as const,
  appointmentDelete: ['patients', 'appointments', 'delete'] as const
};

export const patientsKeys = keys;
