import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const patientsSearchSchema = z.object({
  tab: optionalEnumSearchParam(['all', 'active', 'inactive']),
  filters: optionalStringSearchParam
});
