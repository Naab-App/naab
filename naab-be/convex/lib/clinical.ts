import {
  ALLERGY_DANGER_LEVELS,
  DENTITION_MODES,
  EXPENSE_CATEGORIES,
  EXPORT_JOB_DURATIONS,
  EXPORT_JOB_ENTITY_TYPES,
  EXPORT_JOB_FORMATS,
  EXPORT_JOB_STATUSES,
  LEDGER_ENTRY_TYPES,
  PATIENT_GENDERS,
  PAYMENT_METHODS,
  PRESCRIPTION_STATUSES,
  TREATMENT_PLAN_STATUSES,
  TREATMENT_SCOPES,
  VISIT_STATUSES
} from '@naab/shared/clinical';
import { v } from 'convex/values';
import { literalUnion } from './validators';

export {
  ALLERGY_DANGER_LEVELS,
  DEFAULT_EXPORT_LIST_LIMIT,
  DEFAULT_TREATMENT_COLOR,
  DEFAULT_TREATMENT_SCOPE,
  DENTITION_MODES,
  EXPENSE_CATEGORIES,
  EXPORT_JOB_DURATIONS,
  EXPORT_JOB_ENTITY_TYPES,
  EXPORT_JOB_FORMATS,
  EXPORT_JOB_STATUSES,
  LEDGER_ENTRY_TYPES,
  MAX_EXPORT_LIST_LIMIT,
  PATIENT_GENDERS,
  PAYMENT_METHODS,
  PRESCRIPTION_STATUSES,
  RECENTLY_ADDED_WINDOW_MS,
  TREATMENT_PLAN_STATUSES,
  TREATMENT_SCOPES,
  VISIT_STATUSES,
  getDentitionForPatient,
  getDentitionForVisit,
  getDentitionToothNumbers,
  getJawForTooth,
  getJawTeeth,
  getTargetToothNumbers,
  getToothSetKey,
  isValidToothNumberForDentition,
  normalizeToothNumbers,
  normalizeTreatmentScope,
  resolvePlacementPayload,
  resolvePlacementTarget
} from '@naab/shared/clinical';

export type {
  AdultToothNumber,
  AllergyDangerLevel,
  ChildToothNumber,
  DentitionMode,
  ExportJobDuration,
  ExportJobEntityType,
  ExportJobFormat,
  ExportJobStatus,
  ExpenseCategory,
  JawPlacement,
  LedgerEntryType,
  PatientGender,
  PaymentMethod,
  PrescriptionStatus,
  ToothNumber,
  ToothPlacementTarget,
  TreatmentPlanStatus,
  TreatmentScope,
  VisitStatus
} from '@naab/shared/clinical';

export const patientGenderValidator = literalUnion(PATIENT_GENDERS);
export const treatmentPlanStatusValidator = literalUnion(
  TREATMENT_PLAN_STATUSES
);
export const visitStatusValidator = literalUnion(VISIT_STATUSES);
export const visitDentitionValidator = literalUnion(DENTITION_MODES);
export const invoiceStatusValidator = v.literal('issued');
export const paymentMethodValidator = literalUnion(PAYMENT_METHODS);
export const ledgerEntryTypeValidator = literalUnion(LEDGER_ENTRY_TYPES);
export const prescriptionStatusValidator = literalUnion(PRESCRIPTION_STATUSES);
export const expenseCategoryValidator = literalUnion(EXPENSE_CATEGORIES);
export const exportJobEntityTypeValidator = literalUnion(
  EXPORT_JOB_ENTITY_TYPES
);
export const exportJobFormatValidator = literalUnion(EXPORT_JOB_FORMATS);
export const exportJobStatusValidator = literalUnion(EXPORT_JOB_STATUSES);
export const exportJobDurationValidator = literalUnion(EXPORT_JOB_DURATIONS);
export const allergyDangerLevelValidator = literalUnion(ALLERGY_DANGER_LEVELS);
export const treatmentScopeValidator = literalUnion(TREATMENT_SCOPES);
