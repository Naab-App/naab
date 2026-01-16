import z from 'zod';

import type { TFunction } from 'i18next';

export const DURATION_OPTIONS = ['15m', '30m', '45m'] as const;
export const VISIT_DURATION_OPTIONS = [
  '15m',
  '30m',
  '45m',
  '1h',
  '2h'
] as const;
export const INTERVAL_UNIT_OPTIONS = ['day', 'week', 'month'] as const;

export type DurationOption = (typeof DURATION_OPTIONS)[number];
export type VisitDurationOption = (typeof VISIT_DURATION_OPTIONS)[number];
export type IntervalUnitOption = (typeof INTERVAL_UNIT_OPTIONS)[number];

export function createVisitSchema(t: TFunction) {
  return z
    .object({
      id: z.string(),
      name: z.string().min(1, t('patientDetail.addTreatmentPlanDialog.validation.visitNameRequired')),
      description: z.string().max(200).optional(),
      duration: z.enum(VISIT_DURATION_OPTIONS),
      scheduledDateTime: z.date({
        required_error: t('patientDetail.addTreatmentPlanDialog.validation.visitDateRequired')
      }),
      price: z.number().min(0).optional(),
      dentistId: z.string().optional(),
      intervalValue: z.number().min(1),
      intervalUnit: z.enum(INTERVAL_UNIT_OPTIONS),
      teethData: z.record(
        z.string(),
        z.object({
          toothNumber: z.number(),
          status: z.enum(['healthy', 'warning', 'danger']),
          comment: z.string().optional()
        })
      )
    })
    .refine((data) => Object.keys(data.teethData).length > 0, {
      message: t('patientDetail.addTreatmentPlanDialog.validation.visitTeethRequired'),
      path: ['teethData']
    });
}

export type Visit = z.infer<ReturnType<typeof createVisitSchema>>;

export function createAddTreatmentPlanFormSchema(t: TFunction) {
  return z
    .object({
      patientId: z.string().optional(),
      name: z
        .string()
        .min(
          1,
          t('patientDetail.addTreatmentPlanDialog.validation.treatmentNameRequired')
        ),
      description: z.string().max(200).optional(),
      branchId: z
        .string()
        .min(
          1,
          t('patientDetail.addTreatmentPlanDialog.validation.branchRequired')
        ),
      hasMultipleVisits: z.boolean(),
      visits: z.array(createVisitSchema(t)),
      duration: z.enum(DURATION_OPTIONS).optional(),
      createInvoice: z.boolean().default(true)
    })
    .refine((data) => data.visits.length >= 1, {
      message: t(
        'patientDetail.addTreatmentPlanDialog.validation.visitsRequired'
      ),
      path: ['visits']
    });
}

export type AddTreatmentPlanFormSchema = z.infer<ReturnType<typeof createAddTreatmentPlanFormSchema>>;

export function createEmptyVisit(): Visit {
  return {
    id: crypto.randomUUID(),
    name: '',
    description: undefined,
    duration: '30m',
    scheduledDateTime: undefined as unknown as Date,
    price: undefined,
    dentistId: undefined,
    intervalValue: 1,
    intervalUnit: 'day',
    teethData: {}
  } as Visit;
}
