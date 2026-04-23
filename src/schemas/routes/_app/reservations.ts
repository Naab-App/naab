import { optionalUuidSearchParam } from '@/schemas/common/search-params';
import { z } from 'zod';

export const reservationsSearchSchema = z.object({
  dentistId: optionalUuidSearchParam
});
