import type { CalendarView, RangeDays } from '@/@types/common/big-calendar';
import { useHotkeys } from '@tanstack/react-hotkeys';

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

function buildReservedKeys(view: CalendarView): string {
  return ['f', 't', ...(view === 'range' ? RANGE_DAY_KEYS : [])].join(',');
}

export function useCalendarHotkeys(props: CalendarHotkeysPropsHook) {
  const enabled = props.enabled ?? true;
  const rangeEnabled = enabled && props.view === 'range';

  useHotkeys(
    [
      {
        hotkey: 'Escape',
        callback: (event: KeyboardEvent) => {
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
        options: {
          enabled:
            enabled &&
            (props.isFullScreen ||
              props.hasEscapeCancelAction ||
              props.isEventInteractionActive),
          ignoreInputs: false,
          ...ESCAPE_HOTKEY_OPTIONS
        }
      },
      {
        hotkey: 'F',
        callback: runUnlessPrevented(() => props.onFullScreenToggle?.()),
        options: { enabled }
      },
      {
        hotkey: 'T',
        callback: runUnlessPrevented(props.goToToday),
        options: { enabled }
      },
      ...RANGE_DAY_KEYS.map((key, index) => ({
        hotkey: key,
        callback: (event: KeyboardEvent) => {
          if (event.defaultPrevented) {
            return;
          }
          props.setRangeDays((index + 1) as RangeDays);
        },
        options: { enabled: rangeEnabled }
      }))
    ],
    INPUT_HOTKEY_OPTIONS
  );

  return enabled ? buildReservedKeys(props.view) : undefined;
}
