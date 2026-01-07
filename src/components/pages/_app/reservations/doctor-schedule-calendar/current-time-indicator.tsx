import { format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import type { VisibleHours } from '@/@types/common/big-calendar';
import { useCurrentTime } from '@/hooks/common/use-current-time';

const PIXELS_PER_HOUR = 64;

interface CurrentTimeIndicatorProps {
  visibleHours: VisibleHours;
  isToday: boolean;
}

interface CurrentTimeIndicatorComponentProps {
  props: CurrentTimeIndicatorProps;
}

export function CurrentTimeIndicator(componentProps: CurrentTimeIndicatorComponentProps) {
  const props = componentProps.props;
  const { i18n } = useTranslation();
  const currentTime = useCurrentTime();

  const locale = i18n.language === 'ar' ? ar : enUS;

  if (!props.isToday) return null;

  const currentHour = currentTime.getHours();
  if (currentHour < props.visibleHours.from || currentHour >= props.visibleHours.to) {
    return null;
  }

  const getCurrentTimePosition = () => {
    const minutes = currentTime.getHours() * 60 + currentTime.getMinutes();
    const firstHourMinutes = props.visibleHours.from * 60;
    const topMinutes = minutes - firstHourMinutes;
    return (topMinutes / 60) * PIXELS_PER_HOUR;
  };

  const formatCurrentTime = () => format(currentTime, 'h:mm a', { locale });

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-30"
      style={{ top: `${getCurrentTimePosition()}px` }}
    >
      <div className="relative flex items-center">
        <div className="absolute start-16 top-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--error)] rtl:translate-x-1/2" />
        <div className="absolute start-0 flex w-16 -translate-y-1/2 justify-center">
          <span className="rounded bg-[var(--error)] px-1.5 py-0.5 text-xs font-medium text-[var(--text-inverted)]">
            {formatCurrentTime()}
          </span>
        </div>
        <div className="ms-16 h-0 flex-1 border-t-2 border-[color:var(--error)]" />
      </div>
    </div>
  );
}
