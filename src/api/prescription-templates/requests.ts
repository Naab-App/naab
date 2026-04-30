import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
import type {
  CreatePrescriptionTemplateRequest,
  PrescriptionTemplateListFilters,
  PrescriptionTemplateListResponse,
  PrescriptionTemplateResponse,
  UpdatePrescriptionTemplateRequest
} from './types';

function toQueryParams(
  filters: PrescriptionTemplateListFilters
): Record<string, string | undefined> {
  const params: Record<string, string | undefined> = {};

  if (filters.search) params.search = filters.search;
  if (filters.filter) params.filter = filters.filter;
  if (filters.page !== undefined) params.page = String(filters.page);
  if (filters.limit !== undefined) params.limit = String(filters.limit);
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.sortOrder) params.sortOrder = filters.sortOrder;

  return params;
}

async function getTemplatesFn(filters: PrescriptionTemplateListFilters) {
  const response = await apiClient.GET(
    '/api/v1/prescription-templates' as never,
    {
      params: { query: toQueryParams(filters) }
    } as never
  );

  return ensureData(
    response.data as PrescriptionTemplateListResponse | undefined,
    '/api/v1/prescription-templates'
  );
}

async function getTemplateFn(templateId: string) {
  const response = await apiClient.GET(
    '/api/v1/prescription-templates/{templateId}' as never,
    {
      params: { path: { templateId } }
    } as never
  );

  return ensureData(
    response.data as PrescriptionTemplateResponse | undefined,
    `/api/v1/prescription-templates/${templateId}`
  );
}

async function createTemplateFn(body: CreatePrescriptionTemplateRequest) {
  const response = await apiClient.POST(
    '/api/v1/prescription-templates' as never,
    {
      body
    } as never
  );

  return ensureData(
    response.data as PrescriptionTemplateResponse | undefined,
    '/api/v1/prescription-templates'
  );
}

async function updateTemplateFn(
  templateId: string,
  body: UpdatePrescriptionTemplateRequest
) {
  const response = await apiClient.PATCH(
    '/api/v1/prescription-templates/{templateId}' as never,
    {
      params: { path: { templateId } },
      body
    } as never
  );

  return ensureData(
    response.data as PrescriptionTemplateResponse | undefined,
    `/api/v1/prescription-templates/${templateId}`
  );
}

async function deleteTemplateFn(templateId: string) {
  const response = await apiClient.DELETE(
    '/api/v1/prescription-templates/{templateId}' as never,
    {
      params: { path: { templateId } }
    } as never
  );

  return ensureData(
    response.data as { success: true } | undefined,
    `/api/v1/prescription-templates/${templateId}`
  );
}

export {
  getTemplatesFn,
  getTemplateFn,
  createTemplateFn,
  updateTemplateFn,
  deleteTemplateFn
};

export const functions = {
  getTemplates: getTemplatesFn,
  getTemplate: getTemplateFn,
  createTemplate: createTemplateFn,
  updateTemplate: updateTemplateFn,
  deleteTemplate: deleteTemplateFn
};
