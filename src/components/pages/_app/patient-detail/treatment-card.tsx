import { CheckIcon, CheckSquareIcon, ClockIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { ToothTreatment } from '@/hooks/pages/_app/patient-detail/tab-medical-record';
import { formatMonthShort } from '@/utils/common/date-format';

interface TreatmentCardProps {
  treatment: ToothTreatment;
}

export function TreatmentCard(props: TreatmentCardProps) {
  const { t, i18n } = useTranslation();
  const treatment = props.treatment;
  const isDone = treatment.status === 'done';

  const formatDay = (date: Date): string => {
    return date.getDate().toString().padStart(2, '0');
  };

  return (
    <div className="rounded-xl border border-border bg-background-surface p-4">
      <div className="flex items-start gap-6">
        <div className="flex flex-col items-center">
          <span className="text-[10px] font-medium text-text-secondary">
            {formatMonthShort(i18n.language, treatment.date).toUpperCase()}
          </span>
          <span className="text-2xl font-bold text-text-primary">
            {formatDay(treatment.date)}
          </span>
        </div>
        <div className="flex flex-1 items-start gap-10">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-medium uppercase text-text-secondary">
              {t('patientDetail.medicalRecord.condition')}
            </span>
            <span className="text-sm text-text-primary">
              {t(treatment.conditionKey)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-medium uppercase text-text-secondary">
              {t('patientDetail.medicalRecord.treatment')}
            </span>
            <span className="text-sm text-text-primary">
              {t(treatment.treatmentKey)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-medium uppercase text-text-secondary">
              {t('patientDetail.medicalRecord.dentist')}
            </span>
            <span className="text-sm text-text-primary">
              {treatment.dentist}
            </span>
          </div>
        </div>
        <div
          className={`flex items-center gap-1 text-sm font-medium ${
            isDone ? 'text-green-600' : 'text-amber-500'
          }`}
        >
          {isDone ? (
            <CheckIcon weight="bold" className="h-4 w-4" />
          ) : (
            <ClockIcon weight="bold" className="h-4 w-4" />
          )}
          {t(
            isDone
              ? 'patientDetail.medicalRecord.status.done'
              : 'patientDetail.medicalRecord.status.pending'
          )}
        </div>
      </div>
      {treatment.reasonKey && (
        <div className="mt-3 flex items-center gap-2 border-s-2 border-text-secondary/30 ps-3 text-sm text-text-secondary">
          <span>{t('patientDetail.medicalRecord.reason')}:</span>
          <span>{t(treatment.reasonKey)}</span>
        </div>
      )}
      {treatment.noteKeys.length > 0 && (
        <div className="mt-3 flex flex-col gap-2">
          {treatment.noteKeys.map((noteKey, index) => (
            <div
              key={index}
              className="flex items-center gap-2 rounded-lg bg-background-base px-3 py-2"
            >
              <CheckSquareIcon
                weight="fill"
                className="h-4 w-4 text-primary/60"
              />
              <span className="text-sm text-text-primary">{t(noteKey)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
