import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const branchesSearchSchema = z.object({
  tab: optionalEnumSearchParam(['all', 'active', 'inactive']),
  filters: optionalStringSearchParam,
  editId: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});
