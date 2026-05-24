import { ALLERGY_DANGER_LEVELS } from '@naab/shared/clinical';
import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

const ALLERGY_TAB_FILTER_VALUES = ['all', ...ALLERGY_DANGER_LEVELS] as const;

export type AllergyTabFilter = (typeof ALLERGY_TAB_FILTER_VALUES)[number];

export const allergiesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(ALLERGY_TAB_FILTER_VALUES),
  filters: optionalString,
  editId: optionalString,
  highlightId: optionalString
});
