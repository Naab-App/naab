import { useTranslation } from 'react-i18next';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
import {
  type Format,
  NumberFlow,
  useCanAnimate
} from '@/components/ui/number-flow';
import { Slider } from '@/components/ui/slider';
import {
  CALENDAR_ZOOM_MAX,
  CALENDAR_ZOOM_MIN,
  CALENDAR_ZOOM_STEP,
  snapCalendarZoom
} from '@/utils/common/calendar-zoom';

interface CalendarZoomSectionProps {
  value: number;
  onChange: (zoom: number) => void;
}

const CALENDAR_ZOOM_NUMBER_FORMAT: Format = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false
};

export function CalendarZoomSection(props: CalendarZoomSectionProps) {
  const { t } = useTranslation();
  const canAnimate = useCanAnimate();

  const handleValueChange = (values: number[]) => {
    const raw = values[0];
    if (raw === undefined) return;
    const snapped = snapCalendarZoom(raw);
    props.onChange(snapped);
  };

  return (
    <AppearanceSection
      title={t('settings.appearance.calendarZoom.title')}
      description={t('settings.appearance.calendarZoom.description')}
      descriptionMobile={t(
        'settings.appearance.calendarZoom.descriptionMobile'
      )}
    >
      <div className="flex items-center gap-3 min-w-[180px]">
        <NumberFlow
          value={props.value}
          format={CALENDAR_ZOOM_NUMBER_FORMAT}
          suffix="x"
          animated={canAnimate}
          transformTiming={{ duration: 140, easing: 'ease-out' }}
          opacityTiming={{ duration: 90, easing: 'ease-out' }}
          className="min-w-[2.75rem] shrink-0 text-start text-sm font-medium text-text-primary tabular-nums"
        />
        <Slider
          value={[props.value]}
          min={CALENDAR_ZOOM_MIN}
          max={CALENDAR_ZOOM_MAX}
          step={CALENDAR_ZOOM_STEP}
          onValueChange={handleValueChange}
          disablePositionTransition
          className="flex-1 cursor-pointer"
        />
      </div>
    </AppearanceSection>
  );
}
