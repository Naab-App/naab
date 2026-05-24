import { PATIENT_ACTIVITY_FILTER_VALUES } from '@naab/shared/patient-activity';
import { literalUnion } from '../lib/validators';

export const patientActivityFilterValidator = literalUnion(
  PATIENT_ACTIVITY_FILTER_VALUES
);
