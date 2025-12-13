import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { type PatientsHook } from '@/hooks/pages/_app/patients/patients';
import { cn } from '@/utils/common';

interface PrimaryColumnProps {
  patients: PatientsHook;
}

interface PrimaryColumnComponentProps {
  props: PrimaryColumnProps;
}

export function PrimaryColumn(props: PrimaryColumnComponentProps) {
  const patients = props.props.patients;
  const profile = patients.profile;
  const nextAppointment = patients.nextAppointment;
  return (
    <div className="flex flex-col gap-y-3">
      <Card className="p-5 gap-y-4">
        <div className="flex items-center gap-3">
          <Avatar className="size-14">
            <AvatarFallback
              className={cn(
                'text-lg font-semibold',
                profile.avatarColor
              )}
            >
              {profile.avatarInitials}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col gap-y-1">
            <p className="text-lg font-semibold text-text-primary">{profile.name}</p>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'px-3 py-1 text-xs rounded-full',
                  patients.toneBadgeClasses[profile.statusTone]
                )}
              >
                {profile.statusLabel}
              </span>
              <span className="text-text-secondary text-sm">ملف {profile.patientId}</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {patients.infoRows.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.label}
                className="flex items-center gap-3 rounded-lg border border-border-default bg-background-base px-3 py-3"
              >
                <span className="flex size-10 items-center justify-center rounded-lg bg-background-muted text-primary">
                  <Icon className="size-5" weight="duotone" />
                </span>
                <div className="flex flex-col gap-y-0.5">
                  <p className="text-xs text-text-secondary">{row.label}</p>
                  <p className="text-sm font-medium text-text-primary">{row.value}</p>
                </div>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {patients.vitalsRows.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.label}
                className="flex items-center gap-3 rounded-lg border border-border-default bg-background-surface px-3 py-3"
              >
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-5" weight="duotone" />
                </span>
                <div className="flex flex-col gap-y-0.5">
                  <p className="text-xs text-text-secondary">{row.label}</p>
                  <p className="text-sm font-semibold text-text-primary">{row.value}</p>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-border-default bg-background-surface px-4 py-3">
          <div className="flex flex-col gap-y-0.5">
            <p className="text-xs text-text-secondary">آخر زيارة</p>
            <p className="text-sm font-semibold text-text-primary">{profile.lastVisit}</p>
          </div>
          <div className="h-10 w-px bg-border-default/60" />
          <div className="flex flex-col gap-y-0.5">
            <p className="text-xs text-text-secondary">تاريخ الانضمام</p>
            <p className="text-sm font-semibold text-text-primary">{profile.joinedAt}</p>
          </div>
          {nextAppointment && (
            <div className="ms-auto flex flex-col gap-y-0.5 text-right">
              <p className="text-xs text-text-secondary">الموعد القادم</p>
              <p className="text-sm font-semibold text-text-primary">
                {nextAppointment.formattedDate}
              </p>
              <p className="text-xs text-text-secondary">{nextAppointment.reason}</p>
            </div>
          )}
        </div>
      </Card>
      <Card className="p-4 gap-y-3">
        <div className="grid grid-cols-2 gap-3">
          {patients.metrics.map((metric) => (
            <div
              key={metric.label}
              className="flex flex-col gap-y-1 rounded-lg border border-border-default bg-background-base px-3 py-3"
            >
              <p className="text-xs text-text-secondary">{metric.label}</p>
              <p className="text-xl font-semibold text-text-primary">{metric.value}</p>
              <p className="text-xs text-text-secondary">{metric.hint}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card className="p-4 gap-y-3">
        <p className="text-sm font-semibold text-text-primary">تنبيهات وملاحظات</p>
        <div className="flex flex-wrap gap-2">
          {patients.tags.map((tag) => (
            <span
              key={tag.label}
              className={cn(
                'px-3 py-1 text-xs rounded-full border',
                patients.toneBadgeClasses[tag.tone]
              )}
            >
              {tag.label}
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}

