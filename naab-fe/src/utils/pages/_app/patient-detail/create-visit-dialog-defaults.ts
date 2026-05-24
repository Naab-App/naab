import type { CreateVisitDialogFormSchema } from '@/schemas/pages/_app/patient-detail/create-visit-dialog';
import { addMinutes, format } from 'date-fns';
import type { CreateVisitDialogOpenOptions } from '@/stores/dialogs/store';

const DEFAULT_DURATION_MINUTES = 15;

export function buildVisitDateTime(dateValue: string, timeValue: string): Date {
  const [year, month, day] = dateValue.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);

  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

export function getCreateVisitDialogDefaultValues(params: {
  options?: CreateVisitDialogOpenOptions;
  defaultPatientId?: string;
  defaultDentistId?: string;
  defaultBranchId?: string;
}): CreateVisitDialogFormSchema {
  const { options, defaultPatientId, defaultDentistId, defaultBranchId } =
    params;
  const branchId = defaultBranchId ?? '';
  const emptyText = { title: '', notes: '' } as const;

  const editData = options?.editData;
  if (editData) {
    const startDate = new Date(editData.startTime);
    const endDate = new Date(editData.endTime);

    return {
      ...emptyText,
      patientId: editData.patientId,
      dentistId: editData.dentistId,
      branchId,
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
    const beforeHalfHour = now.getMinutes() < 30;
    startDate.setHours(
      now.getHours() + (beforeHalfHour ? 0 : 1),
      beforeHalfHour ? 30 : 0,
      0,
      0
    );
  }

  const defaultEnd = addMinutes(startDate, DEFAULT_DURATION_MINUTES);
  const rangeEnd = options?.endDate ? new Date(options.endDate) : null;
  const endDate =
    rangeEnd && rangeEnd.getTime() > startDate.getTime() ? rangeEnd : defaultEnd;

  return {
    ...emptyText,
    patientId: options?.patientId ?? defaultPatientId ?? '',
    dentistId: options?.dentistId ?? defaultDentistId ?? '',
    branchId,
    date: format(baseDate, 'yyyy-MM-dd'),
    startTime: format(startDate, 'HH:mm'),
    endTime: format(endDate, 'HH:mm')
  };
}
