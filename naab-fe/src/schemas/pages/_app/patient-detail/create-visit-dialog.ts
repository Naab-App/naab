import type { TFunction } from 'i18next';
import z from 'zod';

function timeToMinutes(time: string): number {
  const [hour, minute] = time.split(':').map(Number);

  return hour * 60 + minute;
}

export function createVisitFormSchema(t: TFunction) {
  const patientRequiredMessage = t(
    'patientDetail.createVisitDialog.validation.patientRequired'
  );

  return z
    .object({
      patientId: z.string().trim().min(1, { message: patientRequiredMessage }),
      dentistId: z.string().default(''),
      branchId: z.string().default(''),
      title: z.string().optional(),
      notes: z
        .string()
        .max(200, {
          message: t('patientDetail.createVisitDialog.validation.notesMax')
        })
        .optional(),
      date: z.string().default(''),
      startTime: z.string().default(''),
      endTime: z.string().default('')
    })
    .refine(
      (values) => {
        if (!values.startTime || !values.endTime) return true;

        return timeToMinutes(values.endTime) > timeToMinutes(values.startTime);
      },
      {
        message: t('patientDetail.createVisitDialog.validation.endAfterStart'),
        path: ['endTime']
      }
    );
}

export type CreateVisitDialogFormSchema = z.infer<
  ReturnType<typeof createVisitFormSchema>
>;
