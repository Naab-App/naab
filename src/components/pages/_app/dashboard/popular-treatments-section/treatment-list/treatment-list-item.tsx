import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common/truncate-text';
import type { TreatmentItem } from '@/hooks/pages/_app/dashboard/popular-treatments-section';
import { getContrastForeground } from '@/utils/common/apply-preferences';

interface TreatmentListItemProps {
  treatment: TreatmentItem;
}

export function TreatmentListItem(props: TreatmentListItemProps) {
  const { t } = useTranslation();
  const badgeColor = props.treatment.color;
  const badgeTextColor = getContrastForeground(badgeColor);

  return (
    <div className="@container flex items-center justify-between gap-x-3 rounded-lg bg-background-surface px-3 py-2.5">
      <div className="flex items-center gap-x-2.5 min-w-0">
        <div
          className="size-2.5 shrink-0 rounded-sm"
          style={{ backgroundColor: badgeColor }}
        />
        <TruncateText className="text-text-primary text-sm font-medium">
          {props.treatment.title}
        </TruncateText>
      </div>
      <div className="flex items-center gap-x-3 shrink-0">
        <span className="@max-[260px]:hidden text-text-tertiary text-xs tabular-nums">
          {t('dashboard.popularTreatments.useCount', {
            count: props.treatment.count
          })}
        </span>
        <span
          className="inline-flex items-center justify-center rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums min-w-10"
          style={{
            backgroundColor: badgeColor,
            color: badgeTextColor
          }}
        >
          {props.treatment.percentage}%
        </span>
      </div>
    </div>
  );
}
