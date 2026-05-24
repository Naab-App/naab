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

type RangeDayHotkeyIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

function runUnlessPrevented(action: () => void) {
  return (event: KeyboardEvent) => {
    if (event.defaultPrevented) {
      return;
    }
    action();
  };
}

function useRangeDayHotkeyAt(
  index: RangeDayHotkeyIndex,
  rangeEnabled: boolean,
  view: CalendarView,
  setRangeDays: (days: RangeDays) => void
) {
  const days = (index + 1) as RangeDays;

  useHotkey(
    RANGE_DAY_KEYS[index],
    (event: KeyboardEvent) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(days);
    },
    {
      enabled: rangeEnabled,
      ...INPUT_HOTKEY_OPTIONS
    }
  );
}

function useRangeDayHotkeys(
  enabled: boolean,
  view: CalendarView,
  setRangeDays: (days: RangeDays) => void
) {
  const rangeEnabled = enabled && view === 'range';

  useRangeDayHotkeyAt(0, rangeEnabled, view, setRangeDays);
  useRangeDayHotkeyAt(1, rangeEnabled, view, setRangeDays);
  useRangeDayHotkeyAt(2, rangeEnabled, view, setRangeDays);
  useRangeDayHotkeyAt(3, rangeEnabled, view, setRangeDays);
  useRangeDayHotkeyAt(4, rangeEnabled, view, setRangeDays);
  useRangeDayHotkeyAt(5, rangeEnabled, view, setRangeDays);
  useRangeDayHotkeyAt(6, rangeEnabled, view, setRangeDays);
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
