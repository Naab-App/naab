import { ToothIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TeethSchema } from '@/components/common/teeth-schema/teeth-schema';
import { TreatmentCard } from '@/components/pages/_app/patient-detail/treatment-card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useTabMedicalRecord } from '@/hooks/pages/_app/patient-detail/tab-medical-record';

interface TabMedicalRecordProps {
  patientDetail: PatientDetailHook;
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
                    <ToothIcon weight="fill" className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
                      {toothData.number}
                    </span>
                    <h3 className="text-lg font-semibold text-text-primary">
                      {t(toothData.nameKey)}
                    </h3>
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  {toothData.treatments.map((treatment) => (
                    <TreatmentCard key={treatment.id} treatment={treatment} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ToothIcon weight="duotone" className="size-5" />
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
