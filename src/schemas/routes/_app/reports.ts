import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const reportsSearchSchema = z.object({
  tab: optionalEnumSearchParam(['all', 'payments', 'invoices', 'expenses']),
  filters: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});
