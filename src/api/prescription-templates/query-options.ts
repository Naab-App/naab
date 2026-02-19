import { queryOptions } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { getTemplateFn, getTemplatesFn } from './requests';
import type { PrescriptionTemplateListFilters } from './types';

export function templatesListQueryOptions(
  filters: PrescriptionTemplateListFilters
) {
  return queryOptions({
    queryKey: keys.list(filters),
    queryFn: () => getTemplatesFn(filters),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function templateDetailQueryOptions(templateId: string) {
  return queryOptions({
    queryKey: keys.detail(templateId),
    queryFn: () => getTemplateFn(templateId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export const prescriptionTemplateQueryOptions = {
  list: templatesListQueryOptions,
  detail: templateDetailQueryOptions
};
