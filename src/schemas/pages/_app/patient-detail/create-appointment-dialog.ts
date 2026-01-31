import type { TFunction } from 'i18next';
import z from 'zod';

export function createAppointmentFormSchema(t: TFunction) {
  return z
    .object({
      patientId: z
        .string({
          message: t(
            'patientDetail.createAppointmentDialog.validation.patientRequired'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createAppointmentDialog.validation.patientRequired'
          )
        }),
      dentistId: z
        .string({
          message: t(
            'patientDetail.createAppointmentDialog.validation.dentistRequired'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createAppointmentDialog.validation.dentistRequired'
          )
        }),
      branchId: z
        .string({
          message: t(
            'patientDetail.createAppointmentDialog.validation.branchRequired'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createAppointmentDialog.validation.branchRequired'
          )
        }),
      treatmentPlanId: z.string().optional().nullable(),
      title: z.string().optional(),
      notes: z
        .string()
        .max(200, {
          message: t(
            'patientDetail.createAppointmentDialog.validation.notesMax'
          )
        })
        .optional(),
      scheduledDateTime: z.date().optional(),
      duration: z
        .number()
        .min(15, {
          message: t(
            'patientDetail.createAppointmentDialog.validation.durationMin'
          )
        })
        .max(480, {
          message: t(
            'patientDetail.createAppointmentDialog.validation.durationMax'
          )
        })
        .optional(),
      date: z
        .string({
          message: t(
            'patientDetail.createAppointmentDialog.validation.dateRequired'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createAppointmentDialog.validation.dateRequired'
          )
        }),
      startTime: z
        .string({
          message: t(
            'patientDetail.createAppointmentDialog.validation.startTimeRequired'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createAppointmentDialog.validation.startTimeRequired'
          )
        }),
      endTime: z
        .string({
          message: t(
            'patientDetail.createAppointmentDialog.validation.endTimeRequired'
          )
        })
        .min(1, {
          message: t(
            'patientDetail.createAppointmentDialog.validation.endTimeRequired'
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
          'patientDetail.createAppointmentDialog.validation.endAfterStart'
        ),
        path: ['endTime']
      }
    );
}

export type CreateAppointmentDialogFormSchema = z.infer<
  ReturnType<typeof createAppointmentFormSchema>
>;
