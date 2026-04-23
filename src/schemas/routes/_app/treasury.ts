import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const treasurySearchSchema = z.object({
  tab: optionalEnumSearchParam(['top-doctors', 'transactions']),
  filters: optionalStringSearchParam
});
