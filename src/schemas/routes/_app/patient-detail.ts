import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const patientDetailSearchSchema = z.object({
  tab: optionalEnumSearchParam([
    'patient-information',
    'teeth-diagram',
    'visit-history',
    'invoices',
    'prescriptions'
  ]),
  visitId: optionalStringSearchParam,
  filters: optionalStringSearchParam
});
