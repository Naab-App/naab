import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
import type {
  CreateSavedFilterRequest,
  GetSavedFiltersParams,
  SavedFilterResponse,
  UpdateSavedFilterRequest
} from './types';

async function getSavedFiltersFn(params: GetSavedFiltersParams) {
  const response = await (
    apiClient as never as {
      GET: (
        url: string,
        opts: { params: { query: GetSavedFiltersParams } }
      ) => Promise<{ data: SavedFilterResponse[] | undefined }>;
    }
  ).GET('/api/v1/saved-filters', {
    params: { query: params }
  });

  return ensureData(
    response.data,
    '/api/v1/saved-filters'
  ) as SavedFilterResponse[];
}

async function createSavedFilterFn(body: CreateSavedFilterRequest) {
  const response = await (
    apiClient as never as {
      POST: (
        url: string,
        opts: { body: CreateSavedFilterRequest }
      ) => Promise<{ data: SavedFilterResponse | undefined }>;
    }
  ).POST('/api/v1/saved-filters', { body });

  return ensureData(
    response.data,
    '/api/v1/saved-filters'
  ) as SavedFilterResponse;
}

async function updateSavedFilterFn(
  filterId: string,
  body: UpdateSavedFilterRequest
) {
  const response = await (
    apiClient as never as {
      PATCH: (
        url: string,
        opts: {
          params: { path: { filterId: string } };
          body: UpdateSavedFilterRequest;
        }
      ) => Promise<{ data: SavedFilterResponse | undefined }>;
    }
  ).PATCH('/api/v1/saved-filters/{filterId}', {
    params: { path: { filterId } },
    body
  });

  return ensureData(
    response.data,
    `/api/v1/saved-filters/${filterId}`
  ) as SavedFilterResponse;
}

async function deleteSavedFilterFn(filterId: string) {
  return (
    apiClient as never as {
      DELETE: (
        url: string,
        opts: { params: { path: { filterId: string } } }
      ) => Promise<unknown>;
    }
  ).DELETE('/api/v1/saved-filters/{filterId}', {
    params: { path: { filterId } }
  });
}

export const functions = {
  getSavedFilters: getSavedFiltersFn,
  createSavedFilter: createSavedFilterFn,
  updateSavedFilter: updateSavedFilterFn,
  deleteSavedFilter: deleteSavedFilterFn
};

export {
  getSavedFiltersFn,
  createSavedFilterFn,
  updateSavedFilterFn,
  deleteSavedFilterFn
};
