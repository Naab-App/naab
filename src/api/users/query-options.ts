import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  accountInfo: () =>
    tanstackQueryOptions({
      queryKey: keys.accountInfo,
      queryFn: functions.getAccountInfo
    })
};

export const accountInfoQueryOptions = queryOptions.accountInfo;
