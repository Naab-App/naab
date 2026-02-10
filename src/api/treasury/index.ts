import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './cache-utils';
export * from './types';

export const treasury = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { treasuryKeys } from './keys';
export {
  treasuryBalanceQueryOptions,
  treasurySummaryQueryOptions
} from './query-options';
export { getTreasuryBalanceFn, getTreasurySummaryFn } from './requests';
