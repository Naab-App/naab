import { SettingsDescriptionRow } from '@/components/pages/_app/settings/settings-row';
import { NumberFlow } from '@/components/ui/number-flow';
import { Slider } from '@/components/ui/slider';
import {
  CALENDAR_ZOOM_NUMBER_FORMAT,
  useCalendarZoomSection
} from '@/hooks/pages/_app/settings/tab-appearance/calendar-zoom-section';
import {
  CALENDAR_ZOOM_MAX,
  CALENDAR_ZOOM_MIN,
  CALENDAR_ZOOM_STEP
} from '@/utils/common/calendar-zoom';

interface CalendarZoomSectionProps {
  value: number;
  onChange: (zoom: number) => void;
}

export function CalendarZoomSection(props: CalendarZoomSectionProps) {
  const calendarZoomSection = useCalendarZoomSection(props);

  return (
    <SettingsDescriptionRow
      title={calendarZoomSection.t('settings.appearance.calendarZoom.title')}
      description={calendarZoomSection.t(
        'settings.appearance.calendarZoom.description'
      )}
      descriptionMobile={calendarZoomSection.t(
        'settings.appearance.calendarZoom.descriptionMobile'
      )}
    >
      <div className="flex min-w-44 items-center gap-3">
        <NumberFlow
          value={calendarZoomSection.displayValue}
          format={CALENDAR_ZOOM_NUMBER_FORMAT}
          suffix="x"
          animated={calendarZoomSection.canAnimate}
          transformTiming={{ duration: 140, easing: 'ease-out' }}
          opacityTiming={{ duration: 90, easing: 'ease-out' }}
          className="min-w-11 shrink-0 text-start text-sm font-medium text-text-primary tabular-nums"
        />
        <Slider
          value={[calendarZoomSection.displayValue]}
          min={CALENDAR_ZOOM_MIN}
          max={CALENDAR_ZOOM_MAX}
          step={CALENDAR_ZOOM_STEP}
          onValueChange={calendarZoomSection.handleValueChange}
          onValueCommit={calendarZoomSection.handleValueCommit}
          disablePositionTransition
          className="flex-1 cursor-pointer"
        />
      </div>
    </SettingsDescriptionRow>
  );
}
