import { Check, CheckSquare, Clock, Tooth } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TeethSchema } from '@/components/common/teeth-schema/teeth-schema';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import {
  type TabMedicalRecordHook,
  type ToothTreatment,
  useTabMedicalRecord
} from '@/hooks/pages/_app/patient-detail/tab-medical-record';
import { formatMonthShort } from '@/utils/common';

interface TabMedicalRecordProps {
  patientDetail: PatientDetailHook;
}

interface TreatmentCardProps {
  treatment: ToothTreatment;
  tabMedicalRecord: TabMedicalRecordHook;
}

function TreatmentCard(props: TreatmentCardProps) {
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
              {t(treatment.conditionKey as never)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-medium uppercase text-text-secondary">
              {t('patientDetail.medicalRecord.treatment')}
            </span>
            <span className="text-sm text-text-primary">
              {t(treatment.treatmentKey as never)}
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
            <Check weight="bold" className="h-4 w-4" />
          ) : (
            <Clock weight="bold" className="h-4 w-4" />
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
          <span>{t(treatment.reasonKey as never)}</span>
        </div>
      )}
      {treatment.noteKeys.length > 0 && (
        <div className="mt-3 flex flex-col gap-2">
          {treatment.noteKeys.map((noteKey, index) => (
            <div
              key={index}
              className="flex items-center gap-2 rounded-lg bg-background-base px-3 py-2"
            >
              <CheckSquare weight="fill" className="h-4 w-4 text-primary/60" />
              <span className="text-sm text-text-primary">
                {t(noteKey as never)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TabMedicalRecord(_props: TabMedicalRecordProps) {
  const { t } = useTranslation();
  const tabMedicalRecord = useTabMedicalRecord();

  return (
    <div className="flex h-full gap-8 overflow-hidden p-6">
      <div className="flex shrink-0 flex-col rounded-2xl border border-border bg-background-surface p-5">
        <div className="flex items-center justify-center">
          <TeethSchema
            selectedTooth={tabMedicalRecord.selectedTooth}
            onToothSelect={tabMedicalRecord.handleToothSelect}
            getToothStatus={(toothNumber) =>
              tabMedicalRecord.getToothStatusInfo(toothNumber).status
            }
          />
        </div>
      </div>
      <div className="flex flex-1 flex-col overflow-hidden">
        {tabMedicalRecord.allTeethWithTreatments.length > 0 ? (
          <div className="flex flex-1 flex-col gap-6 overflow-y-auto pe-2">
            {tabMedicalRecord.allTeethWithTreatments.map((toothData) => (
              <div key={toothData.number} className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    <Tooth weight="fill" className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
                      {toothData.number}
                    </span>
                    <h3 className="text-lg font-semibold text-text-primary">
                      {t(toothData.nameKey as never)}
                    </h3>
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  {toothData.treatments.map((treatment) => (
                    <TreatmentCard
                      key={treatment.id}
                      treatment={treatment}
                      tabMedicalRecord={tabMedicalRecord}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty className="border-0 h-full">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Tooth weight="duotone" className="size-5" />
              </EmptyMedia>
              <EmptyTitle>
                {t('patientDetail.medicalRecord.noTreatments')}
              </EmptyTitle>
              <EmptyDescription>
                {t('patientDetail.medicalRecord.selectTooth')}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </div>
  );
}
