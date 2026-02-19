import type { QueryClient } from '@tanstack/react-query';
import { keys } from './keys';

export function invalidateTemplateDomain(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: keys.all });
}

export function invalidateTemplateLists(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: keys.lists() });
}

export function invalidateTemplateDetail(
  queryClient: QueryClient,
  templateId: string
) {
  queryClient.invalidateQueries({ queryKey: keys.detail(templateId) });
}
