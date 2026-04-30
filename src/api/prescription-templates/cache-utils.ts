import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { keys } from './keys';
import type {
  CreatePrescriptionTemplateRequest,
  PrescriptionTemplateListResponse,
  PrescriptionTemplateResponse,
  UpdatePrescriptionTemplateRequest
} from './types';

type TemplateListItem = PrescriptionTemplateListResponse['data'][number];

export type TemplateOptimisticContext = OptimisticContext<
  PrescriptionTemplateResponse,
  PrescriptionTemplateListResponse
>;

const cacheUtils = createCacheUtils<
  PrescriptionTemplateResponse,
  PrescriptionTemplateListResponse,
  CreatePrescriptionTemplateRequest,
  UpdatePrescriptionTemplateRequest,
  TemplateListItem
>({
  keys: {
    all: keys.all,
    lists: keys.lists,
    detail: keys.detail
  },
  createOptimisticItem: (newTemplate) => ({
    id: crypto.randomUUID(),
    name: newTemplate.name,
    organizationId: '',
    medications: newTemplate.medications.map((med, index) => ({
      id: crypto.randomUUID(),
      templateId: '',
      drugName: med.drugName,
      dosage: med.dosage ?? null,
      route: med.route ?? null,
      frequency: med.frequency ?? null,
      duration: med.duration ?? null,
      specialInstructions: med.specialInstructions ?? null,
      sortOrder: med.sortOrder ?? index,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    })),
    medicationCount: newTemplate.medications.length,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })
});

export const onMutateCreateTemplate = cacheUtils.onMutateCreate;
export const onMutateUpdateTemplate = cacheUtils.onMutateUpdate;
export const onMutateDeleteTemplate = cacheUtils.onMutateDelete;
export const onErrorTemplate = cacheUtils.onError;
export const setCreatedTemplateFromResponse = cacheUtils.setCreatedFromResponse;

export function onSettledTemplate(
  _queryClient: ReturnType<
    typeof import('@tanstack/react-query').useQueryClient
  >,
  _templateId?: string
): void {
  // No invalidation: optimistic updates handle cache. Avoids loading overlay on create/update/delete.
}
