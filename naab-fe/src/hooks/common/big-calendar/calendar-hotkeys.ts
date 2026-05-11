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

  const reservedKeys = useMemo(() => {
    const keys = ['f', 't'];
    if (view === 'range') {
      keys.push('1', '2', '3', '4', '5', '6', '7');
    }

    return keys.join(',');
  }, [view]);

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
      preventDefault: false,
      stopPropagation: false,
      conflictBehavior: 'allow'
    }
  );

  useHotkey(
    'F',
    (event: KeyboardEvent) => {
      if (event.defaultPrevented) {
        return;
      }
      onFullScreenToggle?.();
    },
    {
      enabled,
      ignoreInputs: true
    }
  );

  useHotkey(
    'T',
    (event) => {
      if (event.defaultPrevented) {
        return;
      }
      goToToday();
    },
    {
      enabled,
      ignoreInputs: true
    }
  );

  useHotkey(
    '1',
    (event: KeyboardEvent) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(1 as RangeDays);
    },
    {
      enabled: enabled && view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '2',
    (event: KeyboardEvent) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(2 as RangeDays);
    },
    {
      enabled: enabled && view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '3',
    (event: KeyboardEvent) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(3 as RangeDays);
    },
    {
      enabled: enabled && view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '4',
    (event: KeyboardEvent) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(4 as RangeDays);
    },
    {
      enabled: enabled && view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '5',
    (event: KeyboardEvent) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(5 as RangeDays);
    },
    {
      enabled: enabled && view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '6',
    (event: KeyboardEvent) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(6 as RangeDays);
    },
    {
      enabled: enabled && view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '7',
    (event: KeyboardEvent) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(7 as RangeDays);
    },
    {
      enabled: enabled && view === 'range',
      ignoreInputs: true
    }
  );

  return enabled ? reservedKeys : undefined;
}
