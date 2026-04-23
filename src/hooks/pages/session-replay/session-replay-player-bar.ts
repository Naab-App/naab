import {
  type FormEvent,
  type MutableRefObject,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  ConvexBugReportDetail,
  ConvexReplayBookmark
} from '@/lib/convex/api';
import { useHotkey } from '@tanstack/react-hotkeys';
import { type Replayer, ReplayerEvents } from 'rrweb';
import { SESSION_REPLAY_SPEED_OPTIONS } from '@/constants/pages/session-replay';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { hapticTap } from '@/utils/common/haptics';
import { getReplayBookmarkSliderMax } from '@/utils/pages/session-replay/replay-bookmark-separation';
import { formatSessionReplayTime } from '@/utils/pages/session-replay/replay-time';

function getSessionReplayTimelineEndSlackMs(endMs: number): number {
  return Math.max(25, Math.min(100, endMs * 0.08));
}

function shouldAcceptSessionReplayFinish(
  actualMs: number,
  endMs: number
): boolean {
  if (endMs <= 0) {
    return true;
  }

  return actualMs + getSessionReplayTimelineEndSlackMs(endMs) >= endMs;
}

interface SessionReplayPlayerBarPropsHook {
  sessionReplayId: string;
  replayer: Replayer | null;
  totalDurationMs: number;
  togglePlaybackRef: MutableRefObject<(() => void) | null>;
  replayBookmarks: ConvexReplayBookmark[];
  bugReport?: ConvexBugReportDetail;
  seekTrackRef: RefObject<HTMLDivElement | null>;
  isEnabled: boolean;
}

export type SessionReplayPlayerBarHook = ReturnType<
  typeof useSessionReplayPlayerBar
>;

export function useSessionReplayPlayerBar(
  props:SessionReplayPlayerBarPropsHook
) {
  const { isAbove } = useBreakpoint();
  const [currentMs, setCurrentMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [visible, setVisible] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [bugInfoOpen, setBugInfoOpen] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const scrubbingActiveRef = useRef(false);
  const playbackEndedRef = useRef(false);
  const wasPlayingBeforeScrubRef = useRef(true);
  const scrubInitRef = useRef(false);
  const scrubFramePendingRef = useRef<number | null>(null);
  const scrubFrameRafRef = useRef(0);
  const rangeRef = useRef<HTMLInputElement>(null);
  const timePrimaryRef = useRef<HTMLSpanElement>(null);
  const scrubDocListenersRef = useRef<(() => void) | null>(null);

  const includeSubSeconds = isAbove('lg');
  const sliderMax = getReplayBookmarkSliderMax(props.totalDurationMs);
  const currentTimeText = formatSessionReplayTime(currentMs, includeSubSeconds);
  const totalTimeText = formatSessionReplayTime(
    props.totalDurationMs,
    includeSubSeconds
  );
  const initialRangeValue = Math.min(Math.round(currentMs), sliderMax);
  const rangeValueText = `${formatSessionReplayTime(initialRangeValue, includeSubSeconds)} / ${totalTimeText}`;
  const bugDescriptionText = props.bugReport?.description?.trim() ?? '';

  const bookmarkMarkers = useMemo(() => {
    if (!props.replayBookmarks.length || sliderMax <= 0) {
      return [];
    }

    return props.replayBookmarks.map((bookmark) => ({
      description: bookmark.description,
      id: bookmark.id,
      left: Math.min(100, Math.max(0, (bookmark.offsetMs / sliderMax) * 100)),
      title: bookmark.title
    }));
  }, [props.replayBookmarks, sliderMax]);

  useEffect(() => {
    setVisible(true);
  }, [props.sessionReplayId]);

  useEffect(() => {
    if (!props.replayer) {
      playbackEndedRef.current = false;
      scrubbingActiveRef.current = false;
      setCurrentMs(0);
      setSpeed(1);
      setIsPlaying(false);
      setSpeedMenuOpen(false);
      setBugInfoOpen(false);

      return;
    }

    playbackEndedRef.current = false;
    scrubbingActiveRef.current = false;
    setCurrentMs(Math.round(props.replayer.getCurrentTime()));
    setSpeed(props.replayer.config.speed ?? 1);
    setIsPlaying(true);
  }, [props.replayer]);

  useEffect(() => {
    if (bugInfoOpen) {
      props.replayer?.pause();
    }
  }, [bugInfoOpen, props.replayer]);

  useEffect(() => {
    if (!props.replayer) {
      return;
    }

    const replayer = props.replayer;
    const onStart = () => {
      playbackEndedRef.current = false;
      if (scrubbingActiveRef.current) {
        return;
      }

      setIsPlaying(true);
      setCurrentMs(Math.round(replayer.getCurrentTime()));
    };
    const onPause = () => {
      setIsPlaying(false);
      if (!scrubbingActiveRef.current) {
        setCurrentMs(Math.round(replayer.getCurrentTime()));
      }
    };
    const onFinish = () => {
      const actualMs = Math.round(replayer.getCurrentTime());
      const endMs = Math.max(0, Math.round(props.totalDurationMs));

      if (!shouldAcceptSessionReplayFinish(actualMs, endMs)) {
        return;
      }

      playbackEndedRef.current = true;
      setIsPlaying(false);
      setCurrentMs(endMs);
    };

    replayer.on(ReplayerEvents.Start, onStart);
    replayer.on(ReplayerEvents.Pause, onPause);
    replayer.on(ReplayerEvents.Finish, onFinish);

    return () => {
      replayer.off(ReplayerEvents.Start, onStart);
      replayer.off(ReplayerEvents.Pause, onPause);
      replayer.off(ReplayerEvents.Finish, onFinish);
    };
  }, [props.replayer, props.totalDurationMs]);

  useEffect(() => {
    if (!isPlaying || !props.replayer) {
      return;
    }

    let raf = 0;

    const tick = () => {
      if (!scrubbingActiveRef.current) {
        setCurrentMs(Math.round(props.replayer?.getCurrentTime() ?? 0));
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
    };
  }, [isPlaying, props.replayer]);

  const togglePlay = useCallback(() => {
    if (!props.replayer) {
      return;
    }

    if (isPlaying) {
      props.replayer.pause();

      return;
    }

    const currentTime = Math.round(props.replayer.getCurrentTime());
    const endTime = Math.max(0, Math.round(props.totalDurationMs));
    const endSlackMs = getSessionReplayTimelineEndSlackMs(endTime);
    const isAtEnd =
      endTime > 0 &&
      (playbackEndedRef.current || currentTime + endSlackMs >= endTime);

    if (isAtEnd) {
      playbackEndedRef.current = false;
      props.replayer.play(0);

      return;
    }

    props.replayer.play(currentTime);
  }, [isPlaying, props.replayer, props.totalDurationMs]);

  useEffect(() => {
    props.togglePlaybackRef.current = togglePlay;

    return () => {
      props.togglePlaybackRef.current = null;
    };
  }, [props.togglePlaybackRef, togglePlay]);

  const restart = useCallback(() => {
    props.replayer?.play(0);
  }, [props.replayer]);

  const applySpeed = useCallback(
    (nextSpeed: number) => {
      setSpeed(nextSpeed);
      props.replayer?.setConfig({ speed: nextSpeed });
    },
    [props.replayer]
  );

  const removeScrubDocumentListeners = useCallback(() => {
    scrubDocListenersRef.current?.();
    scrubDocListenersRef.current = null;
  }, []);

  const finalizeScrub = useCallback(() => {
    if (!scrubInitRef.current || !props.replayer) {
      return;
    }

    removeScrubDocumentListeners();
    cancelAnimationFrame(scrubFrameRafRef.current);
    scrubFrameRafRef.current = 0;
    scrubFramePendingRef.current = null;

    const rawValue = rangeRef.current ? Number(rangeRef.current.value) : NaN;

    scrubInitRef.current = false;
    scrubbingActiveRef.current = false;
    setIsScrubbing(false);

    if (!Number.isFinite(rawValue)) {
      return;
    }

    const nextValue = Math.round(Math.min(Math.max(0, rawValue), sliderMax));

    if (nextValue < sliderMax) {
      playbackEndedRef.current = false;
    }

    if (wasPlayingBeforeScrubRef.current) {
      props.replayer.play(nextValue);
    } else {
      props.replayer.pause(nextValue);
      setCurrentMs(nextValue);
    }

    hapticTap('selection');
  }, [props.replayer, removeScrubDocumentListeners, sliderMax]);

  const scheduleScrubFrame = useCallback(() => {
    if (scrubFrameRafRef.current !== 0 || !props.replayer) {
      return;
    }

    scrubFrameRafRef.current = requestAnimationFrame(() => {
      scrubFrameRafRef.current = 0;
      const target = scrubFramePendingRef.current;

      if (target === null || !scrubInitRef.current || !props.replayer) {
        return;
      }

      props.replayer.pause(target);
    });
  }, [props.replayer]);

  const handleRangePointerDown = useCallback(
    (event: PointerEvent<HTMLInputElement>) => {
      if (event.button !== 0 || scrubInitRef.current || !props.replayer) {
        return;
      }

      scrubInitRef.current = true;
      scrubbingActiveRef.current = true;
      setIsScrubbing(true);
      wasPlayingBeforeScrubRef.current = isPlaying;

      if (isPlaying) {
        props.replayer.pause();
      }

      const initialValue = Math.round(
        Math.min(Math.max(0, Number(event.currentTarget.value)), sliderMax)
      );

      scrubFramePendingRef.current = initialValue;
      props.replayer.pause(initialValue);
      event.currentTarget.setAttribute(
        'aria-valuetext',
        `${formatSessionReplayTime(initialValue, includeSubSeconds)} / ${formatSessionReplayTime(props.totalDurationMs, includeSubSeconds)}`
      );

      if (timePrimaryRef.current) {
        timePrimaryRef.current.textContent = formatSessionReplayTime(
          initialValue,
          includeSubSeconds
        );
      }

      const handleDocumentPointerUp = () => {
        document.removeEventListener('pointerup', handleDocumentPointerUp);
        document.removeEventListener('pointercancel', handleDocumentPointerUp);
        scrubDocListenersRef.current = null;
        finalizeScrub();
      };

      document.addEventListener('pointerup', handleDocumentPointerUp);
      document.addEventListener('pointercancel', handleDocumentPointerUp);
      scrubDocListenersRef.current = () => {
        document.removeEventListener('pointerup', handleDocumentPointerUp);
        document.removeEventListener('pointercancel', handleDocumentPointerUp);
      };
    },
    [
      finalizeScrub,
      includeSubSeconds,
      isPlaying,
      props.replayer,
      props.totalDurationMs,
      sliderMax
    ]
  );

  const handleRangeInput = useCallback(
    (event: FormEvent<HTMLInputElement>) => {
      if (!props.replayer) {
        return;
      }

      const nextValue = Math.round(
        Math.min(Math.max(0, Number(event.currentTarget.value)), sliderMax)
      );

      if (!scrubInitRef.current) {
        scrubInitRef.current = true;
        scrubbingActiveRef.current = true;
        setIsScrubbing(true);
        wasPlayingBeforeScrubRef.current = isPlaying;

        if (isPlaying) {
          props.replayer.pause();
        }

        props.replayer.pause(nextValue);
      }

      scrubFramePendingRef.current = nextValue;
      scheduleScrubFrame();
      event.currentTarget.setAttribute(
        'aria-valuetext',
        `${formatSessionReplayTime(nextValue, includeSubSeconds)} / ${formatSessionReplayTime(props.totalDurationMs, includeSubSeconds)}`
      );

      if (timePrimaryRef.current) {
        timePrimaryRef.current.textContent = formatSessionReplayTime(
          nextValue,
          includeSubSeconds
        );
      }
    },
    [
      includeSubSeconds,
      isPlaying,
      props.replayer,
      props.totalDurationMs,
      scheduleScrubFrame,
      sliderMax
    ]
  );

  const handleRangeBlur = useCallback(() => {
    if (scrubInitRef.current) {
      finalizeScrub();
    }
  }, [finalizeScrub]);

  const handleSpeedMenuOpenChange = useCallback((nextOpen: boolean) => {
    setSpeedMenuOpen(nextOpen);
  }, []);

  const handleBugInfoOpenChange = useCallback((nextOpen: boolean) => {
    setBugInfoOpen(nextOpen);
  }, []);

  const handleSpeedValueChange = useCallback(
    (value: string) => {
      applySpeed(Number(value));
    },
    [applySpeed]
  );

  const openBugInfo = useCallback(() => {
    setBugInfoOpen(true);
  }, []);

  const toggleVisible = useCallback(() => {
    setVisible((currentVisible) => !currentVisible);
  }, []);

  useEffect(() => {
    if (isScrubbing) {
      return;
    }

    if (!rangeRef.current) {
      return;
    }

    const rangeValue = Math.min(Math.round(currentMs), sliderMax);
    const nextValue = String(rangeValue);

    if (rangeRef.current.value !== nextValue) {
      rangeRef.current.value = nextValue;
    }

    rangeRef.current.setAttribute(
      'aria-valuetext',
      `${formatSessionReplayTime(rangeValue, includeSubSeconds)} / ${formatSessionReplayTime(props.totalDurationMs, includeSubSeconds)}`
    );
  }, [
    currentMs,
    includeSubSeconds,
    isScrubbing,
    props.totalDurationMs,
    sliderMax
  ]);

  useLayoutEffect(() => {
    if (!isScrubbing || !rangeRef.current || !timePrimaryRef.current) {
      return;
    }

    const rangeValue = Math.min(
      Math.round(Number(rangeRef.current.value)),
      sliderMax
    );

    timePrimaryRef.current.textContent = formatSessionReplayTime(
      rangeValue,
      includeSubSeconds
    );
  }, [includeSubSeconds, isScrubbing, sliderMax]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(scrubFrameRafRef.current);
      scrubFrameRafRef.current = 0;
      scrubFramePendingRef.current = null;
      scrubDocListenersRef.current?.();
      scrubDocListenersRef.current = null;
    };
  }, []);

  useHotkey(
    'H',
    (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }

      event.preventDefault();
      toggleVisible();
    },
    {
      conflictBehavior: 'allow',
      enabled: props.isEnabled,
      ignoreInputs: true,
      preventDefault: false
    }
  );

  useHotkey(
    'R',
    (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }

      event.preventDefault();
      restart();
    },
    {
      conflictBehavior: 'allow',
      enabled: props.isEnabled,
      ignoreInputs: true,
      preventDefault: false
    }
  );

  useHotkey(
    'Space',
    (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }

      event.preventDefault();
      togglePlay();
    },
    {
      conflictBehavior: 'allow',
      enabled: props.isEnabled && !speedMenuOpen && !bugInfoOpen,
      ignoreInputs: true,
      preventDefault: false
    }
  );

  useHotkey(
    { key: 'I' },
    (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }

      if (bugInfoOpen) {
        event.preventDefault();
        handleBugInfoOpenChange(false);

        return;
      }

      if (!props.bugReport) {
        return;
      }

      event.preventDefault();
      openBugInfo();
    },
    {
      conflictBehavior: 'allow',
      enabled:
        props.isEnabled &&
        !speedMenuOpen &&
        (bugInfoOpen || Boolean(props.bugReport)),
      ignoreInputs: true,
      preventDefault: false
    }
  );

  return {
    bookmarkMarkers,
    bugDescriptionText,
    bugInfoOpen,
    bugReport: props.bugReport,
    currentMs,
    currentTimeText,
    includeSubSeconds,
    initialRangeValue,
    isPlaying,
    isScrubbing,
    openBugInfo,
    rangeRef,
    rangeValueText,
    replayBookmarks: props.replayBookmarks,
    restart,
    speed,
    speedMenuOpen,
    speedOptions: SESSION_REPLAY_SPEED_OPTIONS,
    timePrimaryRef,
    togglePlay,
    toggleVisible,
    totalDurationMs: props.totalDurationMs,
    totalTimeText,
    visible,
    handleBugInfoOpenChange,
    handleRangeBlur,
    handleRangeInput,
    handleRangePointerDown,
    handleSpeedMenuOpenChange,
    handleSpeedValueChange
  };
}
