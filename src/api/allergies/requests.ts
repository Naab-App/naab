import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
import type {
  AllergyListResponse,
  AllergyResponse,
  AssignPatientAllergiesRequest,
  CreateAllergyRequest,
  GetAllergiesQueryParams,
  PatientAllergiesResponse,
  UpdateAllergyRequest
} from './types';

async function getAllergiesFn(params?: GetAllergiesQueryParams) {
  const response = await (
    apiClient as never as {
      GET: (
        url: string,
        opts?: { params?: { query?: GetAllergiesQueryParams } }
      ) => Promise<{ data: AllergyListResponse | undefined }>;
    }
  ).GET(
    '/api/v1/allergies',
    params ? { params: { query: params } } : undefined
  );

  return ensureData(response.data, '/api/v1/allergies') as AllergyListResponse;
}

async function createAllergyFn(body: CreateAllergyRequest) {
  const response = await (
    apiClient as never as {
      POST: (
        url: string,
        opts: { body: CreateAllergyRequest }
      ) => Promise<{ data: AllergyResponse | undefined }>;
    }
  ).POST('/api/v1/allergies', { body });

  return ensureData(response.data, '/api/v1/allergies') as AllergyResponse;
}

async function updateAllergyFn(allergyId: string, body: UpdateAllergyRequest) {
  const response = await (
    apiClient as never as {
      PATCH: (
        url: string,
        opts: {
          params: { path: { allergyId: string } };
          body: UpdateAllergyRequest;
        }
      ) => Promise<{ data: AllergyResponse | undefined }>;
    }
  ).PATCH('/api/v1/allergies/{allergyId}', {
    params: { path: { allergyId } },
    body
  });

  return ensureData(
    response.data,
    `/api/v1/allergies/${allergyId}`
  ) as AllergyResponse;
}

async function deleteAllergyFn(allergyId: string) {
  return (
    apiClient as never as {
      DELETE: (
        url: string,
        opts: { params: { path: { allergyId: string } } }
      ) => Promise<unknown>;
    }
  ).DELETE('/api/v1/allergies/{allergyId}', {
    params: { path: { allergyId } }
  });
}

async function getPatientAllergiesFn(patientId: string) {
  const response = await (
    apiClient as never as {
      GET: (
        url: string,
        opts: { params: { path: { patientId: string } } }
      ) => Promise<{ data: PatientAllergiesResponse | undefined }>;
    }
  ).GET('/api/v1/allergies/patient/{patientId}', {
    params: { path: { patientId } }
  });

  return ensureData(
    response.data,
    `/api/v1/allergies/patient/${patientId}`
  ) as PatientAllergiesResponse;
}

async function assignPatientAllergiesFn(
  patientId: string,
  body: AssignPatientAllergiesRequest
) {
  const response = await (
    apiClient as never as {
      PUT: (
        url: string,
        opts: {
          params: { path: { patientId: string } };
          body: AssignPatientAllergiesRequest;
        }
      ) => Promise<{ data: PatientAllergiesResponse | undefined }>;
    }
  ).PUT('/api/v1/allergies/patient/{patientId}', {
    params: { path: { patientId } },
    body
  });

  return ensureData(
    response.data,
    `/api/v1/allergies/patient/${patientId}`
  ) as PatientAllergiesResponse;
}

async function removePatientAllergyFn(patientId: string, allergyId: string) {
  return (
    apiClient as never as {
      DELETE: (
        url: string,
        opts: { params: { path: { patientId: string; allergyId: string } } }
      ) => Promise<unknown>;
    }
  ).DELETE('/api/v1/allergies/patient/{patientId}/{allergyId}', {
    params: { path: { patientId, allergyId } }
  });
}

export const functions = {
  getAllergies: getAllergiesFn,
  createAllergy: createAllergyFn,
  updateAllergy: updateAllergyFn,
  deleteAllergy: deleteAllergyFn,
  getPatientAllergies: getPatientAllergiesFn,
  assignPatientAllergies: assignPatientAllergiesFn,
  removePatientAllergy: removePatientAllergyFn
};

export {
  getAllergiesFn,
  createAllergyFn,
  updateAllergyFn,
  deleteAllergyFn,
  getPatientAllergiesFn,
  assignPatientAllergiesFn,
  removePatientAllergyFn
};
