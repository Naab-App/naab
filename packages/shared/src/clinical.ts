export const PATIENT_GENDERS = ['male', 'female', 'other'] as const;
export const TREATMENT_PLAN_STATUSES = [
  'draft',
  'active',
  'cancelled'
] as const;
export const VISIT_STATUSES = [
  'scheduled',
  'completed',
  'cancelled',
  'no_show'
] as const;
export const TREATMENT_SCOPES = ['tooth', 'jaw', 'full_mouth'] as const;
export const DENTITION_MODES = ['adult', 'child'] as const;
export const PAYMENT_METHODS = [
  'cash',
  'card',
  'bank_transfer',
  'credit'
] as const;
export const LEDGER_ENTRY_TYPES = [
  'payment_credit',
  'refund_credit',
  'manual_adjustment'
] as const;
export const PRESCRIPTION_STATUSES = ['draft', 'issued', 'cancelled'] as const;
export const EXPENSE_CATEGORIES = ['stock_purchase', 'other'] as const;
export const EXPORT_JOB_ENTITY_TYPES = [
  'payments',
  'invoices',
  'expenses'
] as const;
export const EXPORT_JOB_FORMATS = ['csv', 'xlsx'] as const;
export const EXPORT_JOB_STATUSES = [
  'pending',
  'processing',
  'completed',
  'failed',
  'cancelled'
] as const;
export const EXPORT_JOB_DURATIONS = [
  'last_day',
  'last_week',
  'last_month',
  'last_year',
  'all_time'
] as const;
export const ALLERGY_DANGER_LEVELS = ['danger', 'normal'] as const;

export const FINISHED_VISIT_STATUSES = ['completed', 'cancelled', 'no_show'] as const;

export const DEFAULT_TREATMENT_COLOR = '#888888';

export const RECENTLY_ADDED_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export const DEFAULT_EXPORT_LIST_LIMIT = 10;
export const MAX_EXPORT_LIST_LIMIT = 100;

export type AllergyDangerLevel = (typeof ALLERGY_DANGER_LEVELS)[number];
export type DentitionMode = (typeof DENTITION_MODES)[number];
export type ExportJobDuration = (typeof EXPORT_JOB_DURATIONS)[number];
export type ExportJobEntityType = (typeof EXPORT_JOB_ENTITY_TYPES)[number];
export type ExportJobFormat = (typeof EXPORT_JOB_FORMATS)[number];
export type ExportJobStatus = (typeof EXPORT_JOB_STATUSES)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type LedgerEntryType = (typeof LEDGER_ENTRY_TYPES)[number];
export type PatientGender = (typeof PATIENT_GENDERS)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type PrescriptionStatus = (typeof PRESCRIPTION_STATUSES)[number];
export type TreatmentPlanStatus = (typeof TREATMENT_PLAN_STATUSES)[number];
export type TreatmentScope = (typeof TREATMENT_SCOPES)[number];
export type VisitStatus = (typeof VISIT_STATUSES)[number];

export const DEFAULT_TREATMENT_SCOPE: TreatmentScope = 'tooth';

export const ADULT_TOOTH_NUMBERS = [
  11, 12, 13, 14, 15, 16, 17, 18, 21, 22, 23, 24, 25, 26, 27, 28, 31, 32, 33,
  34, 35, 36, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48
] as const;

export const CHILD_TOOTH_NUMBERS = [
  51, 52, 53, 54, 55, 61, 62, 63, 64, 65, 71, 72, 73, 74, 75, 81, 82, 83, 84, 85
] as const;

export type AdultToothNumber = (typeof ADULT_TOOTH_NUMBERS)[number];
export type ChildToothNumber = (typeof CHILD_TOOTH_NUMBERS)[number];
export type ToothNumber = AdultToothNumber | ChildToothNumber;

export function isVisitStatus(value: unknown): value is VisitStatus {
  return typeof value === 'string' && VISIT_STATUSES.includes(value as never);
}

export function getDentitionForPatient(
  patient: { isChild?: boolean } | null | undefined
): DentitionMode {
  return patient?.isChild === true ? 'child' : 'adult';
}

export function getDentitionForVisit(
  visit: { dentition?: DentitionMode | null } | null | undefined
): DentitionMode {
  return visit?.dentition ?? 'adult';
}

export function isValidToothNumberForDentition(
  toothNumber: number,
  dentition: DentitionMode
): boolean {
  if (!Number.isInteger(toothNumber)) {
    return false;
  }

  return dentition === 'child'
    ? CHILD_TOOTH_NUMBERS.includes(toothNumber as ChildToothNumber)
    : ADULT_TOOTH_NUMBERS.includes(toothNumber as AdultToothNumber);
}

export type JawPlacement = 'upper' | 'lower';

export type ToothPlacementTarget =
  | { kind: 'tooth'; toothNumber: number }
  | { kind: 'jaw'; jaw: JawPlacement; dentition: DentitionMode }
  | { kind: 'full_mouth'; dentition: DentitionMode };

export function normalizeTreatmentScope(
  scope: TreatmentScope | null | undefined
): TreatmentScope {
  return scope ?? DEFAULT_TREATMENT_SCOPE;
}

export function normalizeToothNumbers(
  toothNumber: number,
  toothNumbers?: readonly number[] | null
): number[] {
  const source = toothNumbers?.length ? toothNumbers : [toothNumber];

  return Array.from(new Set(source)).sort((left, right) => left - right);
}

export function getToothSetKey(toothNumbers: readonly number[]): string {
  if (!toothNumbers.length) {
    return '';
  }

  return normalizeToothNumbers(toothNumbers[0] ?? 0, toothNumbers).join(',');
}

export function getDentitionToothNumbers(dentition: DentitionMode): number[] {
  return [
    ...(dentition === 'child' ? CHILD_TOOTH_NUMBERS : ADULT_TOOTH_NUMBERS)
  ];
}

export function getJawForTooth(
  toothNumber: number,
  dentition: DentitionMode
): JawPlacement {
  const splitAt = dentition === 'child' ? 70 : 30;

  return toothNumber < splitAt ? 'upper' : 'lower';
}

export function getJawTeeth(
  dentition: DentitionMode,
  jaw: JawPlacement
): number[] {
  const teeth = getDentitionToothNumbers(dentition);
  const splitAt = dentition === 'child' ? 70 : 30;

  return teeth.filter((tooth) =>
    jaw === 'upper' ? tooth < splitAt : tooth >= splitAt
  );
}

export function getTargetToothNumbers(target: ToothPlacementTarget): number[] {
  switch (target.kind) {
    case 'tooth':
      return [target.toothNumber];
    case 'jaw':
      return getJawTeeth(target.dentition, target.jaw);
    case 'full_mouth':
      return getDentitionToothNumbers(target.dentition);
  }
}

export function resolvePlacementTarget(
  scope: TreatmentScope,
  anchorTooth: number,
  dentition: DentitionMode
): ToothPlacementTarget {
  switch (scope) {
    case 'tooth':
      return { kind: 'tooth', toothNumber: anchorTooth };
    case 'jaw':
      return {
        kind: 'jaw',
        jaw: getJawForTooth(anchorTooth, dentition),
        dentition
      };
    case 'full_mouth':
      return { kind: 'full_mouth', dentition };
  }
}

export function resolvePlacementPayload(target: ToothPlacementTarget): {
  toothNumber: number;
  toothNumbers: number[];
  scope: TreatmentScope;
} {
  const toothNumbers = getTargetToothNumbers(target);
  const scope =
    target.kind === 'tooth'
      ? 'tooth'
      : target.kind === 'jaw'
        ? 'jaw'
        : 'full_mouth';

  return {
    toothNumber: toothNumbers[0] ?? 0,
    toothNumbers,
    scope
  };
}
