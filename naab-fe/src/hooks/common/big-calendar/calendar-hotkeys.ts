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
    if (!event.defaultPrevented) {
      action();
    }
  };
}

function useRangeDayHotkey(
  key: (typeof RANGE_DAY_KEYS)[number],
  days: RangeDays,
  rangeEnabled: boolean,
  setRangeDays: (days: RangeDays) => void
) {
  useHotkey(key, runUnlessPrevented(() => setRangeDays(days)), {
    enabled: rangeEnabled,
    ...INPUT_HOTKEY_OPTIONS
  });
}

export function useCalendarHotkeys(props: CalendarHotkeysPropsHook) {
  const enabled = props.enabled ?? true;
  const rangeEnabled = enabled && props.view === 'range';

  useHotkey(
    'Escape',
    (event: KeyboardEvent) => {
      if (props.cancelEscapeCancelAction()) {
        event.preventDefault();
        event.stopPropagation();

        return;
      }

      if (props.isEventInteractionActive || !props.isFullScreen) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      props.onFullScreenToggle?.();
    },
    {
      enabled:
        enabled &&
        (props.isFullScreen ||
          props.hasEscapeCancelAction ||
          props.isEventInteractionActive),
      ignoreInputs: false,
      ...ESCAPE_HOTKEY_OPTIONS
    }
  );

  useHotkey(
    'F',
    runUnlessPrevented(() => props.onFullScreenToggle?.()),
    { enabled, ...INPUT_HOTKEY_OPTIONS }
  );
  useHotkey('T', runUnlessPrevented(props.goToToday), {
    enabled,
    ...INPUT_HOTKEY_OPTIONS
  });

  useRangeDayHotkey('1', 1, rangeEnabled, props.setRangeDays);
  useRangeDayHotkey('2', 2, rangeEnabled, props.setRangeDays);
  useRangeDayHotkey('3', 3, rangeEnabled, props.setRangeDays);
  useRangeDayHotkey('4', 4, rangeEnabled, props.setRangeDays);
  useRangeDayHotkey('5', 5, rangeEnabled, props.setRangeDays);
  useRangeDayHotkey('6', 6, rangeEnabled, props.setRangeDays);
  useRangeDayHotkey('7', 7, rangeEnabled, props.setRangeDays);

  if (!enabled) {
    return undefined;
  }

  return ['f', 't', ...(props.view === 'range' ? RANGE_DAY_KEYS : [])].join(
    ','
  );
}
