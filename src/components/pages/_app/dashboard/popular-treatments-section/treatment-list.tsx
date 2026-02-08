import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import type { TreatmentItem } from '@/hooks/pages/_app/dashboard/popular-treatments-section';
import { getContrastForeground } from '@/utils/common/apply-preferences';

interface TreatmentListProps {
  treatments: TreatmentItem[];
}

interface TreatmentListItemProps {
  treatment: TreatmentItem;
  usedLabel: string;
}

export function TreatmentList(props: TreatmentListProps) {
  const { t } = useTranslation();
  const usedLabel = t('dashboard.popularTreatments.used');

  if (props.treatments.length === 0) return null;

  return (
    <div className="flex flex-col gap-y-1.5">
      {props.treatments.map((treatment) => (
        <TreatmentListItem key={treatment.title} treatment={treatment} usedLabel={usedLabel} />
      ))}
    </div>
  );
}

function TreatmentListItem(props: TreatmentListItemProps) {
  return (
    <div className="flex items-center justify-between gap-x-3 rounded-lg bg-background-surface px-3 py-2.5">
      <div className="flex items-center gap-x-2.5 min-w-0 flex-1">
        <div
          className="size-2.5 shrink-0 rounded-sm"
          style={{ backgroundColor: props.treatment.color }}
        />
        <TruncateText className="text-text-primary text-sm font-medium">
          {props.treatment.title}
        </TruncateText>
      </div>
      <div className="flex items-center gap-x-3 shrink-0">
        <span className="text-text-tertiary text-xs tabular-nums">
          {props.treatment.count} {props.usedLabel}
        </span>
        <span
          className="inline-flex items-center justify-center rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums min-w-10"
          style={{
            backgroundColor: props.treatment.color,
            color: getContrastForeground(props.treatment.color),
          }}
        >
          {props.treatment.percentage}%
        </span>
      </div>
    </div>
  );
}
