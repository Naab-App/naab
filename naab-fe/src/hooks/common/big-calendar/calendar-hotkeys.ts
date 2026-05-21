import { useMemo } from 'react';
import type { CalendarView, RangeDays } from '@/@types/common/big-calendar';
import { useHotkey } from '@tanstack/react-hotkeys';

interface CalendarHotkeysPropsHook {
  enabled?: boolean;
  view: CalendarView;
  isFullScreen: boolean | undefined;
  onFullScreenToggle: (() => void) | undefined;
  isEventInteractionActive: boolean;
  hasEscapeCancelAction: boolean;
  cancelEscapeCancelAction: () => boolean;
  goToToday: () => void;
  setRangeDays: (days: RangeDays) => void;
}

const INPUT_HOTKEY_OPTIONS = { ignoreInputs: true } as const;

const ESCAPE_HOTKEY_OPTIONS = {
  preventDefault: false,
  stopPropagation: false,
  conflictBehavior: 'allow'
} as const;

const RANGE_DAY_KEYS = ['1', '2', '3', '4', '5', '6', '7'] as const;

function runUnlessPrevented(action: () => void) {
  return (event: KeyboardEvent) => {
    if (event.defaultPrevented) {
      return;
    }
    action();
  };
}

function useRangeDayHotkeys(
  enabled: boolean,
  view: CalendarView,
  setRangeDays: (days: RangeDays) => void
) {
  const rangeEnabled = enabled && view === 'range';

  const onRangeDay = (days: RangeDays) => (event: KeyboardEvent) => {
    if (event.defaultPrevented || view !== 'range') {
      return;
    }
    setRangeDays(days);
  };

  useHotkey('1', onRangeDay(1), {
    enabled: rangeEnabled,
    ...INPUT_HOTKEY_OPTIONS
  });
  useHotkey('2', onRangeDay(2), {
    enabled: rangeEnabled,
    ...INPUT_HOTKEY_OPTIONS
  });
  useHotkey('3', onRangeDay(3), {
    enabled: rangeEnabled,
    ...INPUT_HOTKEY_OPTIONS
  });
  useHotkey('4', onRangeDay(4), {
    enabled: rangeEnabled,
    ...INPUT_HOTKEY_OPTIONS
  });
  useHotkey('5', onRangeDay(5), {
    enabled: rangeEnabled,
    ...INPUT_HOTKEY_OPTIONS
  });
  useHotkey('6', onRangeDay(6), {
    enabled: rangeEnabled,
    ...INPUT_HOTKEY_OPTIONS
  });
  useHotkey('7', onRangeDay(7), {
    enabled: rangeEnabled,
    ...INPUT_HOTKEY_OPTIONS
  });
}

export function useCalendarHotkeys(props: CalendarHotkeysPropsHook) {
  const {
    enabled = true,
    view,
    isFullScreen,
    onFullScreenToggle,
    isEventInteractionActive,
    hasEscapeCancelAction,
    cancelEscapeCancelAction,
    goToToday,
    setRangeDays
  } = props;

  const reservedKeys = useMemo(
    () => ['f', 't', ...(view === 'range' ? RANGE_DAY_KEYS : [])].join(','),
    [view]
  );

  useHotkey(
    'Escape',
    (event: KeyboardEvent) => {
      if (cancelEscapeCancelAction()) {
        event.preventDefault();
        event.stopPropagation();

        return;
      }

      if (isEventInteractionActive || !isFullScreen) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      onFullScreenToggle?.();
    },
    {
      enabled:
        enabled &&
        (isFullScreen || hasEscapeCancelAction || isEventInteractionActive),
      ignoreInputs: false,
      ...ESCAPE_HOTKEY_OPTIONS
    }
  );

  useHotkey(
    'F',
    runUnlessPrevented(() => onFullScreenToggle?.()),
    { enabled, ...INPUT_HOTKEY_OPTIONS }
  );
  useHotkey('T', runUnlessPrevented(goToToday), {
    enabled,
    ...INPUT_HOTKEY_OPTIONS
  });

  useRangeDayHotkeys(enabled, view, setRangeDays);

  return enabled ? reservedKeys : undefined;
}
