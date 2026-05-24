import type { VisitResponse } from '@/lib/convex/data/visits';
import type { TFunction } from 'i18next';
import { visitCardDateTextClass } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visit-card-styles';
import { formatVisitScheduleLabel } from '@/utils/pages/_app/patient-detail/visit-schedule-label';

interface VisitCardScheduleTextProps {
  visit: VisitResponse;
  locale: string;
  notScheduledLabel: string;
  t: TFunction;
}

export function VisitCardScheduleText(props: VisitCardScheduleTextProps) {
  const label = formatVisitScheduleLabel({
    visit: props.visit,
    locale: props.locale,
    notScheduledLabel: props.notScheduledLabel,
    t: props.t
  });

  return (
    <span className={visitCardDateTextClass} dir="auto">
      {label}
    </span>
  );
}
