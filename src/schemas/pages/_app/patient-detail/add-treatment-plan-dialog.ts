import type { TFunction } from 'i18next';
import z from 'zod';

export const DURATION_OPTIONS = ['15m', '30m', '45m'] as const;
export const VISIT_DURATION_OPTIONS = [
  '15m',
  '30m',
  '45m',
  '1h',
  '2h',
  '3h'
] as const;
export const INTERVAL_UNIT_OPTIONS = ['day', 'week', 'month'] as const;

export type DurationOption = (typeof DURATION_OPTIONS)[number];
export type VisitDurationOption = (typeof VISIT_DURATION_OPTIONS)[number];
export type IntervalUnitOption = (typeof INTERVAL_UNIT_OPTIONS)[number];

export function createVisitSchema(t: TFunction) {
  return z.object({
    id: z.string(),
    name: z
      .string()
      .min(
        2,
        t('patientDetail.addTreatmentPlanDialog.validation.visitNameMinLength')
      )
      .max(
        255,
        t('patientDetail.addTreatmentPlanDialog.validation.visitNameMaxLength')
      ),
    description: z
      .string()
      .max(1000, {
        message: t(
          'patientDetail.addTreatmentPlanDialog.validation.visitDescriptionMax'
        )
      })
      .optional(),
    duration: z.enum(VISIT_DURATION_OPTIONS).optional(),
    scheduledDateTime: z.date().optional(),
    price: z
      .number({
        required_error: t(
          'patientDetail.addTreatmentPlanDialog.validation.priceRequired'
        ),
        invalid_type_error: t(
          'patientDetail.addTreatmentPlanDialog.validation.priceRequired'
        )
      })
      .int()
      .min(0, {
        message: t('patientDetail.addTreatmentPlanDialog.validation.priceMin')
      }),
    dentistId: z.string().optional(),
    intervalValue: z.number().min(1, {
      message: t(
        'patientDetail.addTreatmentPlanDialog.validation.intervalValueMin'
      )
    }),
    intervalUnit: z.enum(INTERVAL_UNIT_OPTIONS),
    teethData: z
      .record(
        z.string(),
        z.object({
          toothNumber: z.number(),
          status: z.enum(['healthy', 'warning', 'danger']),
          comment: z
            .string()
            .max(1000, {
              message: t(
                'patientDetail.addTreatmentPlanDialog.validation.teethCommentMax'
              )
            })
            .optional()
        })
      )
      .refine((data) => Object.keys(data).length > 0, {
        message: t(
          'patientDetail.addTreatmentPlanDialog.validation.visitTeethRequired'
        )
      }),
    stockItems: z
      .array(
        z.object({
          stockItemId: z.string(),
          name: z.string(),
          quantity: z.number().min(1, {
            message: t(
              'patientDetail.addTreatmentPlanDialog.validation.stockQuantityMin'
            )
          })
        })
      )
      .optional()
      .default([])
  });
}

export type Visit = z.infer<ReturnType<typeof createVisitSchema>>;

export function createAddTreatmentPlanFormSchema(t: TFunction) {
  return z.object({
    patientId: z.string().optional(),
    name: z
      .string()
      .min(
        1,
        t(
          'patientDetail.addTreatmentPlanDialog.validation.treatmentNameRequired'
        )
      )
      .max(
        255,
        t(
          'patientDetail.addTreatmentPlanDialog.validation.treatmentNameMaxLength'
        )
      ),
    description: z
      .string()
      .max(2000, {
        message: t(
          'patientDetail.addTreatmentPlanDialog.validation.descriptionMax'
        )
      })
      .optional(),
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
  });
}

export type AddTreatmentPlanFormSchema = z.infer<
  ReturnType<typeof createAddTreatmentPlanFormSchema>
>;

export function createEmptyVisit(defaults?: {
  scheduledDateTime?: Date;
  duration?: VisitDurationOption;
}): Visit {
  return {
    id: crypto.randomUUID(),
    name: '',
    description: undefined,
    duration: defaults?.duration,
    scheduledDateTime: defaults?.scheduledDateTime,
    price: undefined as unknown as number,
    dentistId: undefined,
    intervalValue: 1,
    intervalUnit: 'day',
    teethData: {},
    stockItems: []
  };
}
