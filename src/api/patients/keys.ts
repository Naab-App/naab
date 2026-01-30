import type {
  GetPatientAppointmentsQueryParams,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  GetToothHistoryQueryParams
} from './types';

export const patientsKeys = {
  all: ['patients'] as const,

  lists: () => [...patientsKeys.all, 'list'] as const,
  list: (params?: GetPatientsQueryParams) =>
    [...patientsKeys.lists(), params] as const,

  summaries: () => [...patientsKeys.all, 'summary'] as const,
  summary: (params?: GetPatientsSummaryQueryParams) =>
    [...patientsKeys.summaries(), params] as const,

  infiniteSummaries: () => [...patientsKeys.all, 'infinite-summary'] as const,
  infiniteSummary: (search?: string) =>
    [...patientsKeys.infiniteSummaries(), { search }] as const,

  details: () => [...patientsKeys.all, 'detail'] as const,
  detail: (patientId: string) =>
    [...patientsKeys.details(), patientId] as const,

  dentists: () => [...patientsKeys.all, 'dentists'] as const,
  patientDentists: (patientId: string) =>
    [...patientsKeys.dentists(), patientId] as const,

  appointments: () => [...patientsKeys.all, 'appointments'] as const,
  appointmentLists: () => [...patientsKeys.appointments(), 'list'] as const,
  appointmentList: (
    patientId: string,
    params?: GetPatientAppointmentsQueryParams
  ) => [...patientsKeys.appointmentLists(), patientId, params] as const,

  toothHistory: () => [...patientsKeys.all, 'tooth-history'] as const,
  patientToothHistory: (
    patientId: string,
    params?: GetToothHistoryQueryParams
  ) => [...patientsKeys.toothHistory(), patientId, params] as const,

  create: ['patients', 'create'] as const,
  update: ['patients', 'update'] as const,
  delete: ['patients', 'delete'] as const,
  appointmentCreate: ['patients', 'appointments', 'create'] as const,
  appointmentUpdate: ['patients', 'appointments', 'update'] as const,
  appointmentDelete: ['patients', 'appointments', 'delete'] as const
};
