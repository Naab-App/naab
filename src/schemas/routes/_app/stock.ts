import {
  optionalEnumSearchParam,
  optionalStringSearchParam,
  optionalUuidSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const stockSearchSchema = z.object({
  tab: optionalEnumSearchParam([
    'all',
    'in_stock',
    'low_stock',
    'out_of_stock'
  ]),
  category: optionalStringSearchParam,
  vendor: optionalStringSearchParam,
  branchId: optionalUuidSearchParam,
  filters: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});
