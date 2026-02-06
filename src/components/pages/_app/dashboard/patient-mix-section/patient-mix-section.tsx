import { useTranslation } from 'react-i18next';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const MOCK_PATIENT_MIX = {
  newPatients: {
    count: 21,
    percentage: 36.52
  },
  returningPatients: {
    count: 142,
    percentage: 61.41
  }
} as const;

const RETURNING_PATIENTS_BAR_PATTERN =
  'repeating-linear-gradient(90deg, color-mix(in srgb, var(--text-tertiary) 40%, transparent) 0px, color-mix(in srgb, var(--text-tertiary) 40%, transparent) 2px, transparent 2px, transparent 5px)';

export function PatientMixSection() {
  const { t } = useTranslation();

  const newPatientsPercentage = MOCK_PATIENT_MIX.newPatients.percentage;
  const returningPatientsPercentage =
    MOCK_PATIENT_MIX.returningPatients.percentage;
  const normalizedTotal = newPatientsPercentage + returningPatientsPercentage;

  const newPatientsWidth =
    normalizedTotal > 0 ? (newPatientsPercentage / normalizedTotal) * 100 : 0;
  const returningPatientsWidth = 100 - newPatientsWidth;

  const formattedNewPatientsPercentage = newPatientsPercentage.toFixed(2);
  const formattedReturningPatientsPercentage =
    returningPatientsPercentage.toFixed(2);

  return (
    <Card className="gap-y-3 md:gap-y-4 w-full">
      <CardHeader className="p-0 md:p-0">
        <CardTitle className="flex flex-col gap-y-0">
          <p className="text-text-primary text-sm md:text-base font-semibold">
            {t('dashboard.patientMix.title')}
          </p>
          <p className="text-text-tertiary text-xs md:text-sm font-normal hidden md:block">
            {t('dashboard.patientMix.subtitle')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0 md:p-0">
        <div className="flex flex-col">
          <div className="flex w-full">
            <div
              className="min-w-0 border-s border-border-default ps-3 md:ps-3 pe-3 md:pe-4 pb-3 pt-1 flex flex-col justify-between gap-3.5"
              style={{ width: `${newPatientsWidth}%` }}
            >
              <p className="text-text-primary text-base md:text-lg font-semibold leading-none">
                {MOCK_PATIENT_MIX.newPatients.count}
              </p>
              <div className="flex flex-col gap-1">
                <p className="text-text-secondary text-xs md:text-sm font-medium leading-none">
                  {formattedNewPatientsPercentage}%
                </p>
                <p className="text-text-tertiary text-xs md:text-sm leading-tight">
                  {t('dashboard.patientMix.newPatients')}
                </p>
              </div>
            </div>
            <div
              className="min-w-0 ps-3 md:ps-3 border-s border-border-default pb-3 pt-1 flex flex-col justify-between gap-2"
              style={{ width: `${returningPatientsWidth}%` }}
            >
              <p className="text-text-primary text-base md:text-lg font-semibold leading-none">
                {MOCK_PATIENT_MIX.returningPatients.count}
              </p>
              <div className="flex flex-col gap-1">
                <p className="text-text-secondary text-xs md:text-sm font-medium leading-none">
                  {formattedReturningPatientsPercentage}%
                </p>
                <p className="text-text-tertiary text-xs md:text-sm leading-tight">
                  {t('dashboard.patientMix.returningPatients')}
                </p>
              </div>
            </div>
          </div>
          <div className="flex w-full rounded-sm h-4 overflow-hidden">
            <div
              role="img"
              aria-label={`${t('dashboard.patientMix.newPatients')}: ${formattedNewPatientsPercentage}%`}
              className="h-full bg-primary"
              style={{ width: `${newPatientsWidth}%` }}
            />
            <div
              role="img"
              aria-label={`${t('dashboard.patientMix.returningPatients')}: ${formattedReturningPatientsPercentage}%`}
              className="h-full"
              style={{
                width: `${returningPatientsWidth}%`,
                background: RETURNING_PATIENTS_BAR_PATTERN
              }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
