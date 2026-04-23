import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const salesSearchSchema = z.object({
  tab: optionalEnumSearchParam([
    'all',
    'draft',
    'pending',
    'partial',
    'paid',
    'overdue',
    'cancelled'
  ]),
  filters: optionalStringSearchParam
});
