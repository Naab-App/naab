import {
  type MutableRefObject,
  type RefObject,
  useCallback,
  useEffect,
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
import { useSessionReplayScrubbing } from '@/hooks/pages/session-replay/session-replay-scrubbing';
import { getReplayBookmarkSliderMax } from '@/utils/pages/session-replay/replay-bookmark-separation';
import { formatSessionReplayTime } from '@/utils/pages/session-replay/replay-time';
import {
  isSessionReplayAtTimelineEnd,
  shouldAcceptSessionReplayFinish
} from '@/utils/pages/session-replay/replay-timeline';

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
  props: SessionReplayPlayerBarPropsHook
) {
  const { isAbove } = useBreakpoint();
  const [currentMs, setCurrentMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [visible, setVisible] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [bugInfoOpen, setBugInfoOpen] = useState(false);

  const playbackEndedRef = useRef(false);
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

  const handleScrubCommit = useCallback(
    (nextValue: number) => {
      if (nextValue < sliderMax) {
        playbackEndedRef.current = false;
      }
    },
    [sliderMax]
  );

  const scrubbing = useSessionReplayScrubbing({
    replayer: props.replayer,
    isPlaying,
    currentMs,
    sliderMax,
    includeSubSeconds,
    onScrubCommit: handleScrubCommit
  });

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
      scrubbing.scrubbingActiveRef.current = false;
      setCurrentMs(0);
      setSpeed(1);
      setIsPlaying(false);
      setSpeedMenuOpen(false);
      setBugInfoOpen(false);

      return;
    }

    playbackEndedRef.current = false;
    scrubbing.scrubbingActiveRef.current = false;
    setCurrentMs(Math.round(props.replayer.getCurrentTime()));
    setSpeed(props.replayer.config.speed ?? 1);
    setIsPlaying(true);
  }, [props.replayer, scrubbing.scrubbingActiveRef]);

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
      if (scrubbing.scrubbingActiveRef.current) {
        return;
      }

      setIsPlaying(true);
      setCurrentMs(Math.round(replayer.getCurrentTime()));
    };
    const onPause = () => {
      setIsPlaying(false);
      if (!scrubbing.scrubbingActiveRef.current) {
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
  }, [props.replayer, props.totalDurationMs, scrubbing.scrubbingActiveRef]);

  useEffect(() => {
    if (!isPlaying || !props.replayer) {
      return;
    }

    let raf = 0;

    const tick = () => {
      if (!scrubbing.scrubbingActiveRef.current) {
        setCurrentMs(Math.round(props.replayer?.getCurrentTime() ?? 0));
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
    };
  }, [isPlaying, props.replayer, scrubbing.scrubbingActiveRef]);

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

    if (
      isSessionReplayAtTimelineEnd({
        currentTimeMs: currentTime,
        endTimeMs: endTime,
        playbackEnded: playbackEndedRef.current
      })
    ) {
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
    playbackEndedRef.current = false;
    props.replayer?.play(0);
  }, [props.replayer]);

  const applySpeed = useCallback(
    (nextSpeed: number) => {
      setSpeed(nextSpeed);
      props.replayer?.setConfig({ speed: nextSpeed });
    },
    [props.replayer]
  );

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
        props.isEnabled && !speedMenuOpen && (bugInfoOpen || !!props.bugReport),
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
    isScrubbing: scrubbing.isScrubbing,
    openBugInfo,
    rangeRef: scrubbing.rangeRef,
    rangeValueText,
    replayBookmarks: props.replayBookmarks,
    restart,
    speed,
    speedMenuOpen,
    speedOptions: SESSION_REPLAY_SPEED_OPTIONS,
    timePrimaryRef: scrubbing.timePrimaryRef,
    togglePlay,
    toggleVisible,
    totalDurationMs: props.totalDurationMs,
    totalTimeText,
    visible,
    handleBugInfoOpenChange,
    handleRangeBlur: scrubbing.handleRangeBlur,
    handleRangeInput: scrubbing.handleRangeInput,
    handleRangePointerDown: scrubbing.handleRangePointerDown,
    handleSpeedMenuOpenChange,
    handleSpeedValueChange
  };
}
