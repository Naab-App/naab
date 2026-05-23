import { addMinutes, differenceInMinutes, format } from 'date-fns';
import type { CreateVisitDialogFormSchema } from '@/schemas/pages/_app/patient-detail/create-visit-dialog';
import type { CreateVisitDialogOpenOptions } from '@/stores/dialogs/store';

export const DEFAULT_DURATION_MINUTES = 15;

export const buildDateTime = (dateValue: string, timeValue: string) => {
  const [year, month, day] = dateValue.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);

  return new Date(year, month - 1, day, hour, minute, 0, 0);
};

export const getDefaultValues = (
  options?: CreateVisitDialogOpenOptions,
  defaultPatientId?: string,
  defaultDentistId?: string,
  defaultBranchId?: string
): CreateVisitDialogFormSchema => {
  if (options?.editData) {
    const editData = options.editData;
    const startDate = new Date(editData.startTime);
    const endDate = new Date(editData.endTime);
    const durationMinutes = Math.round(
      (endDate.getTime() - startDate.getTime()) / (1000 * 60)
    );

    return {
      patientId: editData.patientId,
      dentistId: editData.dentistId,
      branchId: defaultBranchId ?? '',
      title: '',
      notes: '',
      scheduledDateTime: startDate,
      duration: durationMinutes,
      date: format(startDate, 'yyyy-MM-dd'),
      startTime: format(startDate, 'HH:mm'),
      endTime: format(endDate, 'HH:mm')
    };
  }

  const baseDate = options?.date ? new Date(options.date) : new Date();
  const startDate = new Date(baseDate);

  if (options?.hour !== undefined && options?.minute !== undefined) {
    startDate.setHours(options.hour, options.minute, 0, 0);
  } else {
    const now = new Date();
    const roundedMinutes = now.getMinutes() < 30 ? 30 : 0;
    const roundedHours = now.getHours() + (now.getMinutes() < 30 ? 0 : 1);
    startDate.setHours(roundedHours, roundedMinutes, 0, 0);
  }

  const endDate = addMinutes(startDate, DEFAULT_DURATION_MINUTES);
  const rangeEndDate = options?.endDate ? new Date(options.endDate) : null;
  const resolvedEndDate =
    rangeEndDate && rangeEndDate.getTime() > startDate.getTime()
      ? rangeEndDate
      : endDate;
  const durationMinutes = Math.max(
    DEFAULT_DURATION_MINUTES,
    differenceInMinutes(resolvedEndDate, startDate)
  );

  return {
    patientId: options?.patientId ?? defaultPatientId ?? '',
    dentistId: options?.dentistId ?? defaultDentistId ?? '',
    branchId: defaultBranchId ?? '',
    title: '',
    notes: '',
    scheduledDateTime: startDate,
    duration: durationMinutes,
    date: format(baseDate, 'yyyy-MM-dd'),
    startTime: format(startDate, 'HH:mm'),
    endTime: format(resolvedEndDate, 'HH:mm')
  };
};
