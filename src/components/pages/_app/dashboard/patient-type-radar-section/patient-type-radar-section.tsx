import { useTranslation } from 'react-i18next';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip
} from 'recharts';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePatientTypeRadar } from '@/hooks/pages/_app/dashboard/patient-type-radar';

export function PatientTypeRadarSection() {
  const { t } = useTranslation();
  const { data } = usePatientTypeRadar();

  return (
    <Card className="flex flex-col gap-y-4">
      <CardHeader className="items-center">
        <CardTitle className="flex flex-col gap-y-0.5">
          <p className="text-text-primary text-base font-semibold">
            {t('dashboard.patientTypeRadar.title')}
          </p>
          <p className="text-text-tertiary text-sm font-normal">
            {t('dashboard.patientTypeRadar.subtitle')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="h-85 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
              <PolarGrid className="opacity-20" stroke="var(--color-primary)" />
              <PolarAngleAxis
                dataKey="subject"
                tick={{ fill: 'currentColor', fontSize: 12 }}
                className="text-muted-foreground font-medium"
                tickFormatter={(value) =>
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  t(`dashboard.patientTypeRadar.types.${value}` as any)
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-background)',
                  borderColor: 'var(--color-border)',
                  borderRadius: 'var(--radius)',
                  boxShadow: 'var(--shadow-sm)'
                }}
                itemStyle={{ color: 'var(--color-foreground)' }}
                labelFormatter={(value) =>
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  t(`dashboard.patientTypeRadar.types.${value}` as any)
                }
              />
              <Radar
                name={t('dashboard.patientTypeRadar.patients')}
                dataKey="A"
                stroke="var(--color-primary)"
                fill="var(--color-primary)"
                fillOpacity={0.3}
                className="drop-shadow-lg"
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
