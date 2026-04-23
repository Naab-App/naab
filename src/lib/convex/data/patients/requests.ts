import { api as convexApi } from '@/lib/convex/api';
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
} from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import {
  filterToothHistory,
  toPatientDentistsRequestArgs,
  toPatientListRequestArgs,
  toPatientRequestArgs,
  toPatientsSummaryArgs,
  toToothHistoryRequestArgs
} from '@/lib/convex/data/patients/queries';
import type { FunctionArgs } from 'convex/server';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export async function getPatientsFn(
  params?: GetPatientsQueryParams
): Promise<PatientListResponse> {
  return await requireConvexClient().query(
    convexApi.patients.list,
    toPatientListRequestArgs(params)
  );
}

export async function getPatientsSummaryFn(
  params?: GetPatientsSummaryQueryParams
): Promise<PatientSummaryListResponse> {
  return await requireConvexClient().query(
    convexApi.patients.getSummary,
    toPatientsSummaryArgs(params)
  );
}

export async function getPatientFn(
  patientId: string
): Promise<PatientResponse> {
  return await requireConvexClient().query(
    convexApi.patients.get,
    toPatientRequestArgs(patientId)
  );
}

export async function getPatientDentistsFn(
  patientId: string
): Promise<PatientDentistsResponse> {
  return await requireConvexClient().query(
    convexApi.patients.getDentists,
    toPatientDentistsRequestArgs(patientId)
  );
}

export async function createPatientFn(
  body: CreatePatientRequest
): Promise<CreatePatientResponse> {
  return await requireConvexClient().mutation(
    convexApi.patients.create,
    castConvexArgs<FunctionArgs<typeof convexApi.patients.create>>(body)
  );
}

export async function updatePatientFn(
  patientId: string,
  body: UpdatePatientRequest
): Promise<UpdatePatientResponse> {
  return await requireConvexClient().mutation(
    convexApi.patients.update,
    castConvexArgs<FunctionArgs<typeof convexApi.patients.update>>({
      patientId,
      ...body
    })
  );
}

export async function deletePatientFn(patientId: string): Promise<void> {
  await requireConvexClient().mutation(convexApi.patients.remove, {
    patientId: toPatientRequestArgs(patientId).patientId
  });
}

export async function restorePatientFn(
  patientId: string
): Promise<RestorePatientResponse> {
  return await requireConvexClient().mutation(convexApi.patients.restore, {
    patientId: toPatientRequestArgs(patientId).patientId
  });
}

export async function getToothHistoryFn(
  patientId: string,
  params?: GetToothHistoryQueryParams
): Promise<ToothHistoryResponse> {
  const response = await requireConvexClient().query(
    convexApi.visits.getToothHistoryByPatient,
    toToothHistoryRequestArgs(patientId)
  );

  return filterToothHistory(response, params?.toothNumber) ?? { data: [] };
}

export async function regenerateLinkFn(
  patientId: string
): Promise<RegenerateLinkResponse> {
  return await requireConvexClient().mutation(
    convexApi.patients.regenerateLink,
    { patientId: toPatientRequestArgs(patientId).patientId }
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

export const requests = functions;
