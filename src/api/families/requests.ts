import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
import type {
  CreateFamilyRequest,
  FamilyListResponse,
  FamilyResponse,
  GetFamiliesQueryParams,
  ManageFamilyMembersRequest,
  UpdateFamilyRequest
} from './types';

async function getFamiliesFn(params?: GetFamiliesQueryParams) {
  const response = await (
    apiClient as never as {
      GET: (
        url: string,
        opts?: { params?: { query?: GetFamiliesQueryParams } }
      ) => Promise<{ data: FamilyListResponse | undefined }>;
    }
  ).GET(
    '/api/v1/families',
    params ? { params: { query: params } } : undefined
  );

  return ensureData(response.data, '/api/v1/families') as FamilyListResponse;
}

async function getFamilyFn(familyId: string) {
  const response = await (
    apiClient as never as {
      GET: (
        url: string,
        opts: { params: { path: { familyId: string } } }
      ) => Promise<{ data: FamilyResponse | undefined }>;
    }
  ).GET('/api/v1/families/{familyId}', {
    params: { path: { familyId } }
  });

  return ensureData(
    response.data,
    `/api/v1/families/${familyId}`
  ) as FamilyResponse;
}

async function createFamilyFn(body: CreateFamilyRequest) {
  const response = await (
    apiClient as never as {
      POST: (
        url: string,
        opts: { body: CreateFamilyRequest }
      ) => Promise<{ data: FamilyResponse | undefined }>;
    }
  ).POST('/api/v1/families', { body });

  return ensureData(response.data, '/api/v1/families') as FamilyResponse;
}

async function updateFamilyFn(familyId: string, body: UpdateFamilyRequest) {
  const response = await (
    apiClient as never as {
      PATCH: (
        url: string,
        opts: {
          params: { path: { familyId: string } };
          body: UpdateFamilyRequest;
        }
      ) => Promise<{ data: FamilyResponse | undefined }>;
    }
  ).PATCH('/api/v1/families/{familyId}', {
    params: { path: { familyId } },
    body
  });

  return ensureData(
    response.data,
    `/api/v1/families/${familyId}`
  ) as FamilyResponse;
}

async function deleteFamilyFn(familyId: string) {
  return (
    apiClient as never as {
      DELETE: (
        url: string,
        opts: { params: { path: { familyId: string } } }
      ) => Promise<unknown>;
    }
  ).DELETE('/api/v1/families/{familyId}', {
    params: { path: { familyId } }
  });
}

async function manageFamilyMembersFn(
  familyId: string,
  body: ManageFamilyMembersRequest
) {
  const response = await (
    apiClient as never as {
      PUT: (
        url: string,
        opts: {
          params: { path: { familyId: string } };
          body: ManageFamilyMembersRequest;
        }
      ) => Promise<{ data: FamilyResponse | undefined }>;
    }
  ).PUT('/api/v1/families/{familyId}/members', {
    params: { path: { familyId } },
    body
  });

  return ensureData(
    response.data,
    `/api/v1/families/${familyId}/members`
  ) as FamilyResponse;
}

export const functions = {
  getFamilies: getFamiliesFn,
  getFamily: getFamilyFn,
  createFamily: createFamilyFn,
  updateFamily: updateFamilyFn,
  deleteFamily: deleteFamilyFn,
  manageFamilyMembers: manageFamilyMembersFn
};

export {
  getFamiliesFn,
  getFamilyFn,
  createFamilyFn,
  updateFamilyFn,
  deleteFamilyFn,
  manageFamilyMembersFn
};
