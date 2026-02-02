import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';
export * from './cache-utils';

export const treasury = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { treasuryKeys } from './keys';
export { getTreasuryBalanceFn, getTreasurySummaryFn } from './requests';
export {
  treasuryBalanceQueryOptions,
  treasurySummaryQueryOptions
} from './query-options';
