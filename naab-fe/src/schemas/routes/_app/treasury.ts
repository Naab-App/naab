import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

const TREASURY_TAB_VALUES = ['top-doctors', 'transactions'] as const;

export type TreasuryTabFilter = (typeof TREASURY_TAB_VALUES)[number];

export const treasurySearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(TREASURY_TAB_VALUES),
  filters: optionalString
});

export type TreasurySearch = ReturnType<typeof treasurySearchSchema>;
