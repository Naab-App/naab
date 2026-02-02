import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { GetDentistsQueryParams } from './types';

export const queryOptions = {
  list: (params?: GetDentistsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getDentists(params)
    })
};

export const dentistsListQueryOptions = queryOptions.list;
