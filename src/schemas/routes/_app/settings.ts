import { optionalEnumSearchParam } from '@/schemas/common/search-params';
import { z } from 'zod';

export const settingsSearchSchema = z.object({
  tab: optionalEnumSearchParam([
    'profile',
    'clinic',
    'appearance',
    'notifications',
    'security',
    'billing'
  ])
});
