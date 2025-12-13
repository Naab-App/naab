import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { type PatientsHook } from '@/hooks/pages/_app/patients/patients';
import { cn } from '@/utils/common';

interface OverviewSectionProps {
  patients: PatientsHook;
}

interface OverviewSectionComponentProps {
  props: OverviewSectionProps;
}

export function OverviewSection(props: OverviewSectionComponentProps) {
  const patients = props.props.patients;
  return (
    <div className="flex flex-col gap-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {patients.overview.highlights.map((item) => {
          const Icon = item.icon;
          return (
            <Card
              key={item.label}
              className="p-4 gap-y-2 border-border-default/80 bg-background-base"
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'flex size-10 items-center justify-center rounded-lg',
                    patients.toneBadgeClasses[item.tone]
                  )}
                >
                  <Icon className="size-5" weight="duotone" />
                </span>
                <div className="flex flex-col gap-y-0.5">
                  <p className="text-xs text-text-secondary">{item.label}</p>
                  <p className="text-base font-semibold text-text-primary">{item.value}</p>
                </div>
              </div>
              <p className="text-xs text-text-secondary">{item.caption}</p>
            </Card>
          );
        })}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {patients.overview.cards.map((card) => (
          <Card key={card.title} className="p-4 gap-y-2 bg-background-surface border-border-default/70">
            <p className="text-sm font-semibold text-text-primary">{card.title}</p>
            <p className="text-2xl font-bold text-text-primary">{card.metric}</p>
            <p className="text-xs text-text-secondary">{card.hint}</p>
          </Card>
        ))}
      </div>
      <Card className="p-4 gap-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-text-primary">الأنشطة الحديثة</p>
          <p className="text-xs text-text-secondary">يتم التحديث تلقائياً</p>
        </div>
        <div className="flex flex-col gap-y-3">
          {patients.overview.timeline.map((item) => (
            <div
              key={item.id}
              className="flex items-start gap-3 rounded-lg border border-border-default/60 bg-background-base px-3 py-3"
            >
              <span
                className={cn(
                  'mt-1 inline-flex items-center justify-center rounded-full px-3 py-1 text-xs',
                  item.badgeClass
                )}
              >
                {item.category === 'billing' && 'فاتورة'}
                {item.category === 'appointments' && 'موعد'}
                {item.category === 'treatmentPlans' && 'خطة'}
                {item.category === 'notes' && 'ملاحظة'}
                {item.category === 'overview' && 'عام'}
              </span>
              <div className="flex flex-col gap-y-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-text-primary">{item.title}</p>
                  <p className="text-xs text-text-secondary">{item.date}</p>
                </div>
                <p className="text-xs text-text-secondary">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-background-muted px-3 py-3">
          <div className="flex-1 flex flex-col gap-y-1">
            <p className="text-xs text-text-secondary">نسبة الإنجاز الحالية</p>
            <Progress
              value={patients.overview.progressValue}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}

