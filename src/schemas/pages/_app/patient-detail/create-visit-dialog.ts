import type { TFunction } from 'i18next';
import z from 'zod';

export function createVisitFormSchema(t: TFunction) {
  return z
    .object({
      patientId: z
        .string({
          message: t(
            'patientDetail.createVisitDialog.validation.patientRequired',
            'Patient is required'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createVisitDialog.validation.patientRequired',
            'Patient is required'
          )
        }),
      dentistId: z
        .string({
          message: t(
            'patientDetail.createVisitDialog.validation.dentistRequired',
            'Doctor is required'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createVisitDialog.validation.dentistRequired',
            'Doctor is required'
          )
        }),
      branchId: z
        .string({
          message: t(
            'patientDetail.createVisitDialog.validation.branchRequired',
            'Branch is required'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createVisitDialog.validation.branchRequired',
            'Branch is required'
          )
        }),
      title: z.string().optional(),
      notes: z
        .string()
        .max(200, {
          message: t(
            'patientDetail.createVisitDialog.validation.notesMax',
            'Notes must be at most 200 characters'
          )
        })
        .optional(),
      scheduledDateTime: z.date().optional(),
      duration: z
        .number()
        .min(15, {
          message: t(
            'patientDetail.createVisitDialog.validation.durationMin',
            'Duration must be at least 15 minutes'
          )
        })
        .max(480, {
          message: t(
            'patientDetail.createVisitDialog.validation.durationMax',
            'Duration must be at most 480 minutes'
          )
        })
        .optional(),
      date: z
        .string({
          message: t(
            'patientDetail.createVisitDialog.validation.dateRequired',
            'Date is required'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createVisitDialog.validation.dateRequired',
            'Date is required'
          )
        }),
      startTime: z
        .string({
          message: t(
            'patientDetail.createVisitDialog.validation.startTimeRequired',
            'Start time is required'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createVisitDialog.validation.startTimeRequired',
            'Start time is required'
          )
        }),
      endTime: z
        .string({
          message: t(
            'patientDetail.createVisitDialog.validation.endTimeRequired',
            'End time is required'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createVisitDialog.validation.endTimeRequired',
            'End time is required'
          )
        })
    })
    .refine(
      (values) => {
        if (!values.startTime || !values.endTime) return true;
        const [startHour, startMinute] = values.startTime
          .split(':')
          .map(Number);
        const [endHour, endMinute] = values.endTime.split(':').map(Number);
        const startTotal = startHour * 60 + startMinute;
        const endTotal = endHour * 60 + endMinute;
        return endTotal > startTotal;
      },
      {
        message: t(
          'patientDetail.createVisitDialog.validation.endAfterStart',
          'End time must be after start time'
        ),
        path: ['endTime']
      }
    );
}

export type CreateVisitDialogFormSchema = z.infer<
  ReturnType<typeof createVisitFormSchema>
>;
