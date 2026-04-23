import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const clinicSearchSchema = z.object({
  tab: optionalEnumSearchParam(['top-doctors', 'transactions', 'expenses']),
  filters: optionalStringSearchParam
});
