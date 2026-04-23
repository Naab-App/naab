import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { functions as clinicSetupFunctions } from '../clinic-setup/requests';
import type {
  AllergyResponse,
  AssignPatientAllergiesRequest,
  CreateAllergyRequest,
  GetAllergiesQueryParams,
  UpdateAllergyRequest
} from '../common/api-types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

async function getActiveClinicId() {
  const activeClinic = await clinicSetupFunctions.getActiveClinic();

  if (!activeClinic) {
    throw new Error('No active clinic selected');
  }

  return activeClinic.id;
}

export async function toConvexAllergyListArgs(
  params?: GetAllergiesQueryParams
) {
  const clinicId = await getActiveClinicId();

  return {
    clinicId,
    ...(params?.dangerLevel ? { dangerLevel: params.dangerLevel } : {}),
    ...(params?.filter ? { filter: params.filter } : {}),
    ...(params?.search ? { search: params.search } : {}),
    ...(params?.sortBy ? { sortBy: params.sortBy } : {}),
    ...(params?.sortOrder ? { sortOrder: params.sortOrder } : {})
  } satisfies {
    clinicId: string;
    dangerLevel?: GetAllergiesQueryParams['dangerLevel'];
    filter?: string;
    search?: string;
    sortBy?: GetAllergiesQueryParams['sortBy'];
    sortOrder?: GetAllergiesQueryParams['sortOrder'];
  };
}

async function getAllergiesFn(params?: GetAllergiesQueryParams) {
  return await requireConvexClient().query(
    convexApi.allergies.list,
    await toConvexAllergyListArgs(params)
  );
}

async function createAllergyFn(body: CreateAllergyRequest) {
  const clinicId = await getActiveClinicId();

  return (await requireConvexClient().mutation(convexApi.allergies.create, {
    clinicId,
    name: body.name,
    dangerLevel: body.dangerLevel,
    ...(body.description !== undefined ? { description: body.description } : {})
  })) as AllergyResponse;
}

async function updateAllergyFn(allergyId: string, body: UpdateAllergyRequest) {
  const clinicId = await getActiveClinicId();

  return (await requireConvexClient().mutation(convexApi.allergies.update, {
    clinicId,
    allergyId,
    ...(body.name !== undefined ? { name: body.name } : {}),
    ...(body.description !== undefined
      ? { description: body.description }
      : {}),
    ...(body.dangerLevel !== undefined ? { dangerLevel: body.dangerLevel } : {})
  })) as AllergyResponse;
}

async function deleteAllergyFn(allergyId: string) {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().mutation(convexApi.allergies.remove, {
    clinicId,
    allergyId
  });
}

async function getPatientAllergiesFn(patientId: string) {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().query(
    convexApi.patientAllergies.listForPatient,
    { clinicId, patientId }
  );
}

async function assignPatientAllergiesFn(
  patientId: string,
  body: AssignPatientAllergiesRequest
) {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().mutation(
    convexApi.patientAllergies.setForPatient,
    {
      clinicId,
      patientId,
      allergyIds: body.allergyIds
    }
  );
}

async function removePatientAllergyFn(patientId: string, allergyId: string) {
  const clinicId = await getActiveClinicId();

  await requireConvexClient().mutation(convexApi.patientAllergies.unassign, {
    clinicId,
    patientId,
    allergyId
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
