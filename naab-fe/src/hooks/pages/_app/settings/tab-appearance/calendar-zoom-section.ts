import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Format, useCanAnimate } from '@/components/ui/number-flow';
import { snapCalendarZoom } from '@/utils/common/calendar-zoom';

export interface CalendarZoomSectionPropsHook {
  value: number;
  onChange: (zoom: number) => void;
}

export const CALENDAR_ZOOM_NUMBER_FORMAT: Format = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false
};

export function useCalendarZoomSection(props: CalendarZoomSectionPropsHook) {
  const { t } = useTranslation();
  const canAnimate = useCanAnimate();
  const [displayValue, setDisplayValue] = useState(props.value);

  useEffect(() => {
    setDisplayValue(props.value);
  }, [props.value]);

  const handleValueChange = useCallback((values: number[]) => {
    const raw = values[0];
    if (raw === undefined) return;
    setDisplayValue(snapCalendarZoom(raw));
  }, []);

  const handleValueCommit = useCallback(
    (values: number[]) => {
      const raw = values[0];
      if (raw === undefined) return;

      const snapped = snapCalendarZoom(raw);
      setDisplayValue(snapped);

      if (snapped !== props.value) {
        props.onChange(snapped);
      }
    },
    [props.onChange, props.value]
  );

  return {
    t,
    canAnimate,
    displayValue,
    handleValueChange,
    handleValueCommit
  };
}
