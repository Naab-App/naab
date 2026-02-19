import { useTranslation } from 'react-i18next';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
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

function formatZoomLabel(zoom: number): string {
  if (Number.isInteger(zoom)) {
    return `${zoom}x`;
  }

  return `${zoom}x`;
}

export function CalendarZoomSection(props: CalendarZoomSectionProps) {
  const { t } = useTranslation();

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
    >
      <div className="flex items-center gap-3 min-w-[180px]">
        <span className="text-xs font-medium text-text-primary tabular-nums w-8 text-start shrink-0">
          {formatZoomLabel(props.value)}
        </span>
        <Slider
          value={[props.value]}
          min={CALENDAR_ZOOM_MIN}
          max={CALENDAR_ZOOM_MAX}
          step={CALENDAR_ZOOM_STEP}
          onValueChange={handleValueChange}
          className="flex-1 cursor-pointer"
        />
      </div>
    </AppearanceSection>
  );
}
