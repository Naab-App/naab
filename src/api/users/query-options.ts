import { queryOptions } from '@tanstack/react-query';

import { usersKeys } from './keys';
import { getAccountInfoFn } from './requests';

export function accountInfoQueryOptions() {
  return queryOptions({
    queryKey: usersKeys.accountInfo,
    queryFn: getAccountInfoFn
  });
}
