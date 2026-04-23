import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type {
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  GetToothHistoryQueryParams,
  PatientDentistsResponse,
  PatientListResponse,
  PatientResponse,
  PatientSummaryListResponse,
  RegenerateLinkResponse,
  RestorePatientResponse,
  ToothHistoryResponse,
  UpdatePatientRequest,
  UpdatePatientResponse
} from '../common/api-types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

function toPatientListArgs(params?: GetPatientsQueryParams) {
  return {
    page: params?.page,
    limit: params?.limit,
    search: params?.search,
    filter: params?.filter,
    isActive: params?.isActive,
    status: params?.status,
    gender: params?.gender,
    familyId: params?.familyId,
    primaryDentistId: params?.visitedByDentistId,
    sortBy: params?.sortBy,
    sortOrder: params?.sortOrder
  };
}

export async function getPatientsFn(
  params?: GetPatientsQueryParams
): Promise<PatientListResponse> {
  return await requireConvexClient().query(
    convexApi.patients.list,
    toPatientListArgs(params)
  );
}

export async function getPatientsSummaryFn(
  params?: GetPatientsSummaryQueryParams
): Promise<PatientSummaryListResponse> {
  return await requireConvexClient().query(convexApi.patients.getSummary, {
    page: params?.page,
    limit: params?.limit,
    search: params?.search
  });
}

export async function getPatientFn(
  patientId: string
): Promise<PatientResponse> {
  return await requireConvexClient().query(convexApi.patients.get, {
    patientId
  });
}

export async function getPatientDentistsFn(
  patientId: string
): Promise<PatientDentistsResponse> {
  return await requireConvexClient().query(convexApi.patients.getDentists, {
    patientId
  });
}

export async function createPatientFn(
  body: CreatePatientRequest
): Promise<CreatePatientResponse> {
  return await requireConvexClient().mutation(convexApi.patients.create, body);
}

export async function updatePatientFn(
  patientId: string,
  body: UpdatePatientRequest
): Promise<UpdatePatientResponse> {
  return await requireConvexClient().mutation(convexApi.patients.update, {
    patientId,
    ...body
  });
}

export async function deletePatientFn(patientId: string): Promise<void> {
  await requireConvexClient().mutation(convexApi.patients.remove, {
    patientId
  });
}

export async function restorePatientFn(
  patientId: string
): Promise<RestorePatientResponse> {
  return await requireConvexClient().mutation(convexApi.patients.restore, {
    patientId
  });
}

export async function getToothHistoryFn(
  patientId: string,
  params?: GetToothHistoryQueryParams
): Promise<ToothHistoryResponse> {
  const response = await requireConvexClient().query(
    convexApi.visits.getToothHistoryByPatient,
    { patientId }
  );

  if (params?.toothNumber === undefined) {
    return response;
  }

  return {
    data: response.data.filter(
      (entry) => entry.toothNumber === params.toothNumber
    )
  };
}

export async function regenerateLinkFn(
  patientId: string
): Promise<RegenerateLinkResponse> {
  return await requireConvexClient().mutation(
    convexApi.patients.regenerateLink,
    {
      patientId
    }
  );
}

export const functions = {
  getPatients: getPatientsFn,
  getPatientsSummary: getPatientsSummaryFn,
  getPatient: getPatientFn,
  getPatientDentists: getPatientDentistsFn,
  createPatient: createPatientFn,
  updatePatient: updatePatientFn,
  deletePatient: deletePatientFn,
  restorePatient: restorePatientFn,
  getToothHistory: getToothHistoryFn,
  regenerateLink: regenerateLinkFn
};
