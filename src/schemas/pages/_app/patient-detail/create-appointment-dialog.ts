import { i18n } from '@/integrations/i18n';
import z from 'zod';

export const formSchema = z
  .object({
    patientId: z
      .string({
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.patientRequired'
        )
      })
      .min(1, {
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.patientRequired'
        )
      }),
    dentistId: z
      .string({
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.dentistRequired'
        )
      })
      .min(1, {
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.dentistRequired'
        )
      }),
    title: z
      .string({
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.titleRequired'
        )
      })
      .trim()
      .min(1, {
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.titleRequired'
        )
      })
      .max(120, {
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.titleMax'
        )
      }),
    date: z
      .string({
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.dateRequired'
        )
      })
      .min(1, {
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.dateRequired'
        )
      }),
    startTime: z
      .string({
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.startTimeRequired'
        )
      })
      .min(1, {
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.startTimeRequired'
        )
      }),
    endTime: z
      .string({
        message: i18n.t(
          'patientDetail.createAppointmentDialog.validation.endTimeRequired'
        )
      })
      .min(1, {
        message: i18n.t(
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
      message: i18n.t(
        'patientDetail.createAppointmentDialog.validation.endAfterStart'
      ),
      path: ['endTime']
    }
  );

export type CreateAppointmentDialogFormSchema = z.infer<typeof formSchema>;
