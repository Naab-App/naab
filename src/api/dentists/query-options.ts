import { queryOptions } from '@tanstack/react-query';

import { dentistsKeys } from './keys';
import { getDentistsFn } from './requests';
import type { GetDentistsQueryParams } from './types';

export function dentistsListQueryOptions(params?: GetDentistsQueryParams) {
  return queryOptions({
    queryKey: dentistsKeys.list(params),
    queryFn: () => getDentistsFn(params)
  });
}
