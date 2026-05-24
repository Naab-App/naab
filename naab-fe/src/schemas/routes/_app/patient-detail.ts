import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

const PATIENT_DETAIL_TABS = [
  'patient-information',
  'teeth-diagram',
  'visit-history',
  'invoices',
  'prescriptions'
] as const;

function optionalConvexDocumentIdSearchParam(
  value: unknown
): string | undefined {
  const parsed = optionalStringSearchParam(value);
  if (parsed === undefined || !isLikelyConvexDocumentId(parsed)) {
    return undefined;
  }

  return parsed;
}

export const patientDetailSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(PATIENT_DETAIL_TABS),
  visitId: optionalConvexDocumentIdSearchParam,
  treatmentPlanId: optionalConvexDocumentIdSearchParam,
  filters: optionalStringSearchParam
});
