import * as React from 'react';
import {
  type MutableRefObject,
  type Ref,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  BugReportResponse,
  ReplayBookmarkItem
} from '@/api/bug-reports/types';
import {
  ArrowCounterClockwiseIcon,
  GaugeIcon,
  InfoIcon,
  PauseIcon,
  PlayIcon
} from '@phosphor-icons/react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useTranslation } from 'react-i18next';
import type { Replayer } from 'rrweb';
import { ReplayerEvents } from 'rrweb';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { IconButton } from '@/components/ui/icon-button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { cn } from '@/utils/common/cn';
import { formatDateTime } from '@/utils/common/date-format';
import { hapticTap } from '@/utils/common/haptics';

const SPEED_OPTIONS = [0.5, 1, 1.5, 2] as const;

function formatReplayTime(ms: number, includeSubSeconds = true): string {
  const t = Math.max(0, Math.floor(ms));
  const msPart = t % 1000;
  const totalSec = Math.floor(t / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  if (includeSubSeconds) {
    const centis = Math.floor(msPart / 10);
    const frac = `.${String(centis).padStart(2, '0')}`;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${frac}`;
    }

    return `${m}:${String(s).padStart(2, '0')}${frac}`;
  }

  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatSpeedOptionValue(value: number): string {
  if (!Number.isFinite(value)) {
    return String(value);
  }
  if (Number.isInteger(value)) {
    return String(value);
  }

  return value.toFixed(1);
}

interface SessionReplayTransportControlsProps {
  isPlaying: boolean;
  onRestart: () => void;
  onTogglePlay: () => void;
}

const SessionReplayTransportControls = memo(
  function SessionReplayTransportControls(
    props: SessionReplayTransportControlsProps
  ) {
    const { t } = useTranslation();

    return (
      <div className="flex shrink-0 items-center gap-0.5">
        <Tooltip>
          <TooltipTrigger
            render={
              <IconButton
                type="button"
                variant="ghost"
                size="iconSm"
                className="group rounded-lg text-text-secondary hover:bg-background-elevated"
                aria-label={t('admin.replays.player.restart')}
                tooltip={null}
                icon={ArrowCounterClockwiseIcon}
                iconProps={{
                  className:
                    'size-5 shrink-0 transition-colors duration-200 group-hover:text-primary',
                  weight: 'duotone'
                }}
                onClick={props.onRestart}
              />
            }
          />
          <TooltipContent positionerClassName="z-[60]">
            <span className="whitespace-nowrap">
              {t('admin.replays.player.restart')}
            </span>
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <IconButton
                type="button"
                variant="ghost"
                size="iconSm"
                className={cn(
                  'group rounded-lg hover:bg-background-elevated',
                  props.isPlaying ? 'text-text-secondary' : 'text-primary'
                )}
                aria-label={
                  props.isPlaying
                    ? t('admin.replays.player.pause')
                    : t('admin.replays.player.play')
                }
                tooltip={null}
                icon={props.isPlaying ? PauseIcon : PlayIcon}
                iconProps={{
                  className: cn(
                    'size-5 shrink-0',
                    props.isPlaying
                      ? 'transition-colors duration-200 group-hover:text-primary'
                      : 'transition-opacity duration-200 group-hover:opacity-90'
                  ),
                  weight: 'duotone'
                }}
                onClick={props.onTogglePlay}
              />
            }
          />
          <TooltipContent positionerClassName="z-[60]">
            <span className="whitespace-nowrap">
              {props.isPlaying
                ? t('admin.replays.player.pause')
                : t('admin.replays.player.play')}
            </span>
          </TooltipContent>
        </Tooltip>
      </div>
    );
  }
);

interface SessionReplaySeekControlsProps {
  replayer: Replayer;
  totalDurationMs: number;
  currentMs: number;
  isPlaying: boolean;
  includeSubSeconds: boolean;
  replayBookmarks: ReplayBookmarkItem[];
  playbackEndedRef: MutableRefObject<boolean>;
  scrubbingActiveRef: MutableRefObject<boolean>;
  seekTrackRef?: Ref<HTMLDivElement>;
  onPlaybackTimeMs?: (ms: number) => void;
  setCurrentMs: (value: number) => void;
}

const SessionReplaySeekControls = memo(function SessionReplaySeekControls(
  props: SessionReplaySeekControlsProps
) {
  const {
    replayer,
    totalDurationMs,
    currentMs,
    isPlaying,
    includeSubSeconds,
    replayBookmarks,
    playbackEndedRef,
    scrubbingActiveRef,
    seekTrackRef,
    onPlaybackTimeMs,
    setCurrentMs
  } = props;
  const { t } = useTranslation();

  const [isScrubbing, setIsScrubbing] = useState(false);
  const wasPlayingBeforeScrubRef = useRef(true);
  const scrubInitRef = useRef(false);
  const scrubFramePendingRef = useRef<number | null>(null);
  const scrubFrameRafRef = useRef(0);
  const rangeRef = useRef<HTMLInputElement>(null);
  const timePrimaryRef = useRef<HTMLSpanElement>(null);
  const scrubDocListenersRef = useRef<(() => void) | null>(null);

  const sliderMax = Math.max(Math.round(totalDurationMs), 1);

  useEffect(() => {
    if (isScrubbing) {
      return;
    }
    onPlaybackTimeMs?.(currentMs);
  }, [currentMs, isScrubbing, onPlaybackTimeMs]);

  useEffect(() => {
    const el = rangeRef.current;
    if (!el || isScrubbing) {
      return;
    }
    const v = Math.min(Math.round(currentMs), sliderMax);
    const s = String(v);
    if (el.value !== s) {
      el.value = s;
    }
    el.setAttribute(
      'aria-valuetext',
      `${formatReplayTime(v, includeSubSeconds)} / ${formatReplayTime(totalDurationMs, includeSubSeconds)}`
    );
  }, [currentMs, includeSubSeconds, isScrubbing, sliderMax, totalDurationMs]);

  useLayoutEffect(() => {
    if (!isScrubbing || !rangeRef.current || !timePrimaryRef.current) {
      return;
    }
    const v = Math.min(Math.round(Number(rangeRef.current.value)), sliderMax);
    timePrimaryRef.current.textContent = formatReplayTime(v, includeSubSeconds);
  }, [includeSubSeconds, isScrubbing, sliderMax]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(scrubFrameRafRef.current);
      scrubFrameRafRef.current = 0;
      scrubFramePendingRef.current = null;
      const remove = scrubDocListenersRef.current;
      scrubDocListenersRef.current = null;
      remove?.();
    };
  }, []);

  const scheduleScrubFrame = useCallback(() => {
    if (scrubFrameRafRef.current !== 0) {
      return;
    }
    scrubFrameRafRef.current = requestAnimationFrame(() => {
      scrubFrameRafRef.current = 0;
      const target = scrubFramePendingRef.current;
      if (target === null || !scrubInitRef.current) {
        return;
      }
      replayer.pause(target);
      onPlaybackTimeMs?.(target);
    });
  }, [onPlaybackTimeMs, replayer]);

  const removeDocListeners = useCallback(() => {
    const fn = scrubDocListenersRef.current;
    scrubDocListenersRef.current = null;
    fn?.();
  }, []);

  const finalizeScrub = useCallback(() => {
    if (!scrubInitRef.current) {
      return;
    }
    removeDocListeners();
    cancelAnimationFrame(scrubFrameRafRef.current);
    scrubFrameRafRef.current = 0;
    scrubFramePendingRef.current = null;

    const el = rangeRef.current;
    const raw = el ? Number(el.value) : NaN;
    scrubInitRef.current = false;
    scrubbingActiveRef.current = false;
    setIsScrubbing(false);

    if (!Number.isFinite(raw)) {
      return;
    }

    const next = Math.round(Math.min(Math.max(0, raw), sliderMax));
    if (next < sliderMax) {
      playbackEndedRef.current = false;
    }
    const shouldResume = wasPlayingBeforeScrubRef.current;

    if (shouldResume) {
      replayer.play(next);
    } else {
      replayer.pause(next);
      setCurrentMs(next);
    }

    hapticTap('selection');
  }, [playbackEndedRef, replayer, removeDocListeners, setCurrentMs, sliderMax]);

  const onRangePointerDown = (event: React.PointerEvent<HTMLInputElement>) => {
    if (event.button !== 0) {
      return;
    }
    if (scrubInitRef.current) {
      return;
    }
    scrubInitRef.current = true;
    scrubbingActiveRef.current = true;
    setIsScrubbing(true);
    wasPlayingBeforeScrubRef.current = isPlaying;
    if (isPlaying) {
      replayer.pause();
    }

    const el = event.currentTarget;
    const initial = Math.round(
      Math.min(Math.max(0, Number(el.value)), sliderMax)
    );
    scrubFramePendingRef.current = initial;
    replayer.pause(initial);
    onPlaybackTimeMs?.(initial);
    el.setAttribute(
      'aria-valuetext',
      `${formatReplayTime(initial, includeSubSeconds)} / ${formatReplayTime(totalDurationMs, includeSubSeconds)}`
    );
    if (timePrimaryRef.current) {
      timePrimaryRef.current.textContent = formatReplayTime(
        initial,
        includeSubSeconds
      );
    }

    const onDocUp = () => {
      document.removeEventListener('pointerup', onDocUp);
      document.removeEventListener('pointercancel', onDocUp);
      scrubDocListenersRef.current = null;
      finalizeScrub();
    };
    document.addEventListener('pointerup', onDocUp);
    document.addEventListener('pointercancel', onDocUp);
    scrubDocListenersRef.current = () => {
      document.removeEventListener('pointerup', onDocUp);
      document.removeEventListener('pointercancel', onDocUp);
    };
  };

  const onRangeInput: React.InputEventHandler<HTMLInputElement> = (event) => {
    const el = event.currentTarget;
    const next = Math.round(Math.min(Math.max(0, Number(el.value)), sliderMax));

    if (!scrubInitRef.current) {
      scrubInitRef.current = true;
      scrubbingActiveRef.current = true;
      setIsScrubbing(true);
      wasPlayingBeforeScrubRef.current = isPlaying;
      if (isPlaying) {
        replayer.pause();
      }
      replayer.pause(next);
      onPlaybackTimeMs?.(next);
    }

    scrubFramePendingRef.current = next;
    scheduleScrubFrame();
    el.setAttribute(
      'aria-valuetext',
      `${formatReplayTime(next, includeSubSeconds)} / ${formatReplayTime(totalDurationMs, includeSubSeconds)}`
    );
    if (timePrimaryRef.current) {
      timePrimaryRef.current.textContent = formatReplayTime(
        next,
        includeSubSeconds
      );
    }
  };

  const onRangeBlur = () => {
    if (scrubInitRef.current) {
      finalizeScrub();
    }
  };

  const replayBookmarkTrackOverlay = useMemo(() => {
    if (replayBookmarks.length === 0 || sliderMax <= 0) {
      return null;
    }

    return replayBookmarks.map((bookmark) => {
      const pct = Math.min(
        100,
        Math.max(0, (bookmark.offsetMs / sliderMax) * 100)
      );

      return (
        <Tooltip key={bookmark.id} allowTriggerPress>
          <TooltipTrigger
            render={
              <button
                type="button"
                tabIndex={-1}
                className={cn(
                  'pointer-events-auto absolute top-1/2 flex size-10 touch-manipulation',
                  '-translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full',
                  'm-0 appearance-none border-0 p-0',
                  'bg-transparent shadow-none',
                  'outline-none ring-0 focus-visible:ring-0'
                )}
                style={{ left: `${pct}%` }}
                aria-label={bookmark.title}
              >
                <span
                  className="pointer-events-none h-1.5 w-1 min-w-1 max-w-1 shrink-0 rounded-none bg-amber-500"
                  aria-hidden
                />
              </button>
            }
          />
          <TooltipContent
            side="top"
            className="max-w-xs text-start"
            positionerClassName="z-[60]"
          >
            <p className="font-medium leading-snug">{bookmark.title}</p>
            {bookmark.description ? (
              <p className="mt-1 text-sm text-text-secondary leading-snug">
                {bookmark.description}
              </p>
            ) : null}
          </TooltipContent>
        </Tooltip>
      );
    });
  }, [replayBookmarks, sliderMax]);

  const initialRangeValue = Math.min(Math.round(currentMs), sliderMax);

  return (
    <>
      <p className="min-w-0 shrink-0 font-mono text-[10px] font-medium leading-tight tabular-nums text-text-secondary sm:text-[11px]">
        <span ref={timePrimaryRef} className="text-text-primary">
          {!isScrubbing ? formatReplayTime(currentMs, includeSubSeconds) : null}
        </span>
        <span className="mx-0.5 text-text-tertiary">/</span>
        <span>{formatReplayTime(totalDurationMs, includeSubSeconds)}</span>
      </p>
      <div
        ref={seekTrackRef}
        className="group/slider relative h-10 min-h-10 min-w-24 flex-1 px-0.5 sm:min-w-32"
      >
        <div className="pointer-events-none absolute inset-0 z-[2]">
          {replayBookmarkTrackOverlay}
        </div>
        <input
          ref={rangeRef}
          type="range"
          aria-label={t('admin.replays.player.seekLabel')}
          aria-valuetext={`${formatReplayTime(initialRangeValue, includeSubSeconds)} / ${formatReplayTime(totalDurationMs, includeSubSeconds)}`}
          className={cn(
            'relative z-[1] h-10 w-full cursor-pointer appearance-none bg-transparent',
            'opacity-90 transition-opacity duration-200 group-hover/slider:opacity-100',
            '[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-primary/20',
            '[&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-primary/20',
            '[&::-webkit-slider-thumb]:-mt-1.5 [&::-webkit-slider-thumb]:box-border [&::-webkit-slider-thumb]:size-4.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-primary/50 [&::-webkit-slider-thumb]:bg-background [&::-webkit-slider-thumb]:shadow-sm',
            '[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-4.5 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-primary/50 [&::-moz-range-thumb]:bg-background'
          )}
          defaultValue={initialRangeValue}
          max={sliderMax}
          min={0}
          step={1}
          onBlur={onRangeBlur}
          onInput={onRangeInput}
          onPointerDown={onRangePointerDown}
        />
      </div>
    </>
  );
});

interface SessionReplayPlayerBarProps {
  replayer: Replayer;
  totalDurationMs: number;
  onPlaybackTimeMs?: (ms: number) => void;
  togglePlaybackRef?: MutableRefObject<(() => void) | null>;
  visible?: boolean;
  replayBookmarks?: ReplayBookmarkItem[];
  bugReport?: BugReportResponse;
  seekTrackRef?: Ref<HTMLDivElement>;
}

export function SessionReplayPlayerBar(props: SessionReplayPlayerBarProps) {
  const {
    replayer,
    totalDurationMs,
    onPlaybackTimeMs,
    togglePlaybackRef,
    visible = true,
    replayBookmarks = [],
    bugReport,
    seekTrackRef
  } = props;
  const { t, i18n } = useTranslation();
  const { isAbove } = useBreakpoint();

  const [currentMs, setCurrentMs] = useState(() => replayer.getCurrentTime());
  const [isPlaying, setIsPlaying] = useState(true);
  const scrubbingActiveRef = useRef(false);
  const playbackEndedRef = useRef(false);
  const [speed, setSpeed] = useState(() => replayer.config.speed ?? 1);

  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [bugInfoOpen, setBugInfoOpen] = useState(false);

  const bugDescriptionText = bugReport?.description?.trim() ?? '';

  useEffect(() => {
    playbackEndedRef.current = false;
    scrubbingActiveRef.current = false;
    setCurrentMs(Math.round(replayer.getCurrentTime()));
    setSpeed(replayer.config.speed ?? 1);
    setIsPlaying(true);
  }, [replayer]);

  useEffect(() => {
    if (bugInfoOpen) {
      replayer.pause();
    }
  }, [bugInfoOpen, replayer]);

  useEffect(() => {
    const onStart = () => {
      playbackEndedRef.current = false;
      setIsPlaying(true);
    };
    const onPause = () => {
      setIsPlaying(false);
    };
    const onFinish = () => {
      playbackEndedRef.current = true;
      setIsPlaying(false);
      setCurrentMs(Math.round(totalDurationMs));
    };

    replayer.on(ReplayerEvents.Start, onStart);
    replayer.on(ReplayerEvents.Pause, onPause);
    replayer.on(ReplayerEvents.Finish, onFinish);

    return () => {
      replayer.off(ReplayerEvents.Start, onStart);
      replayer.off(ReplayerEvents.Pause, onPause);
      replayer.off(ReplayerEvents.Finish, onFinish);
    };
  }, [replayer, totalDurationMs]);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    let raf = 0;

    const tick = () => {
      if (!scrubbingActiveRef.current) {
        setCurrentMs(Math.round(replayer.getCurrentTime()));
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
    };
  }, [isPlaying, replayer]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      replayer.pause();

      return;
    }
    const at = Math.round(replayer.getCurrentTime());
    const endMs = Math.max(0, Math.round(totalDurationMs));
    const atEnd = endMs > 0 && (playbackEndedRef.current || at >= endMs);
    if (atEnd) {
      playbackEndedRef.current = false;
      replayer.play(0);

      return;
    }
    replayer.play(at);
  }, [isPlaying, replayer, totalDurationMs]);

  useEffect(() => {
    if (!togglePlaybackRef) {
      return;
    }
    togglePlaybackRef.current = togglePlay;

    return () => {
      togglePlaybackRef.current = null;
    };
  }, [togglePlay, togglePlaybackRef]);

  const restart = useCallback(() => {
    replayer.play(0);
  }, [replayer]);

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
      ignoreInputs: true,
      preventDefault: false,
      conflictBehavior: 'allow'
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
      enabled: !speedMenuOpen && !bugInfoOpen,
      ignoreInputs: true,
      preventDefault: false,
      conflictBehavior: 'allow'
    }
  );

  const applySpeed = useCallback(
    (next: number) => {
      setSpeed(next);
      replayer.setConfig({ speed: next });
    },
    [replayer]
  );

  const setCurrentMsStable = useCallback((value: number) => {
    setCurrentMs(value);
  }, []);

  return (
    <>
      <div
        className={cn(
          'pointer-events-auto fixed bottom-6 left-1/2 z-40 w-[min(56rem,calc(100%-2rem))]',
          '-translate-x-1/2 transition-[transform,opacity] duration-200 ease-out',
          visible
            ? 'translate-y-0 opacity-100'
            : 'translate-y-[calc(100%+2.5rem)] opacity-0 pointer-events-none'
        )}
        dir="ltr"
        aria-hidden={visible ? undefined : true}
      >
        <div
          className={cn(
            'flex min-h-11 items-center gap-2 rounded-xl border border-border-default bg-background-surface',
            'px-2 py-1.5 shadow-lg shadow-black/5 transition-shadow duration-200 sm:gap-3 sm:px-3 sm:py-2'
          )}
        >
          <SessionReplayTransportControls
            isPlaying={isPlaying}
            onRestart={restart}
            onTogglePlay={togglePlay}
          />
          <SessionReplaySeekControls
            replayer={replayer}
            totalDurationMs={totalDurationMs}
            currentMs={currentMs}
            isPlaying={isPlaying}
            includeSubSeconds={isAbove('lg')}
            replayBookmarks={replayBookmarks}
            playbackEndedRef={playbackEndedRef}
            scrubbingActiveRef={scrubbingActiveRef}
            seekTrackRef={seekTrackRef}
            onPlaybackTimeMs={onPlaybackTimeMs}
            setCurrentMs={setCurrentMsStable}
          />
          <div className="flex shrink-0 items-center gap-0.5">
            {bugReport ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <IconButton
                      type="button"
                      variant="ghost"
                      size="iconSm"
                      className="group rounded-lg text-text-secondary hover:bg-background-elevated"
                      aria-label={t('admin.replays.player.bugInfo')}
                      tooltip={null}
                      icon={InfoIcon}
                      iconProps={{
                        className:
                          'size-5 shrink-0 transition-colors duration-200 group-hover:text-primary',
                        weight: 'duotone'
                      }}
                      onClick={() => setBugInfoOpen(true)}
                    />
                  }
                />
                <TooltipContent positionerClassName="z-[60]">
                  <span className="whitespace-nowrap">
                    {t('admin.replays.player.bugInfo')}
                  </span>
                </TooltipContent>
              </Tooltip>
            ) : null}
            <div className="relative shrink-0">
              <Select
                value={String(speed)}
                open={speedMenuOpen}
                onOpenChange={setSpeedMenuOpen}
                onValueChange={(value) => {
                  applySpeed(Number(value));
                }}
              >
                <SelectTrigger
                  size="sm"
                  showChevron={false}
                  aria-expanded={speedMenuOpen}
                  aria-label={`${t('admin.replays.player.speedLabel')}: ${t(
                    'admin.replays.player.speedOption',
                    {
                      value: formatSpeedOptionValue(speed)
                    }
                  )}`}
                  className={cn(
                    'group relative h-8 w-8 min-h-8 min-w-8 shrink-0 justify-center gap-0 overflow-hidden rounded-lg border-0 bg-transparent p-0 shadow-none',
                    'text-text-secondary hover:bg-background-elevated data-[state=open]:bg-background-elevated',
                    speedMenuOpen && 'bg-background-elevated',
                    'focus-visible:ring-0.4',
                    '[&>span]:flex [&>span]:size-full [&>span]:min-w-0 [&>span]:items-center [&>span]:justify-center [&>span]:border-0 [&>span]:p-0',
                    '[&_[data-slot=select-value]]:pointer-events-none [&_[data-slot=select-value]]:absolute [&_[data-slot=select-value]]:inset-0 [&_[data-slot=select-value]]:size-0 [&_[data-slot=select-value]]:min-w-0 [&_[data-slot=select-value]]:overflow-hidden [&_[data-slot=select-value]]:border-0 [&_[data-slot=select-value]]:p-0 [&_[data-slot=select-value]]:opacity-0'
                  )}
                >
                  <div className="flex size-full items-center justify-center">
                    <SelectValue />
                    <GaugeIcon
                      aria-hidden
                      className={cn(
                        'pointer-events-none relative z-[1] size-5 shrink-0 text-text-secondary transition-colors duration-200',
                        'group-hover:text-primary group-data-[state=open]:text-primary',
                        speedMenuOpen && 'text-primary'
                      )}
                      weight="duotone"
                    />
                  </div>
                </SelectTrigger>
                <SelectContent
                  side="top"
                  align="center"
                  position="popper"
                  className="z-[60]"
                >
                  {SPEED_OPTIONS.map((option) => (
                    <SelectItem key={option} value={String(option)}>
                      {t('admin.replays.player.speedOption', {
                        value: formatSpeedOptionValue(option)
                      })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
      {bugReport ? (
        <DialogWrapper
          open={bugInfoOpen}
          onOpenChange={setBugInfoOpen}
          title={bugReport.title}
          icon={InfoIcon}
          hideFooter
          maxWidth="max-w-lg"
          contentClassName="max-h-[85dvh]"
          bodyClassName="gap-0 pb-0"
        >
          <div className="flex max-h-[min(70dvh,40rem)] flex-col gap-6 overflow-y-auto px-6 pb-6">
            <div className="md:hidden shrink-0">
              <p className="text-lg font-semibold leading-snug text-text-primary">
                {bugReport.title}
              </p>
            </div>
            <div className="grid min-h-0 gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
                {t('admin.replays.player.bugDescriptionLabel')}
              </p>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-text-secondary">
                {bugDescriptionText.length > 0
                  ? bugDescriptionText
                  : t('admin.replays.player.noBugDescription')}
              </p>
            </div>
            <div className="grid min-h-0 gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
                {t('admin.replays.player.recordedAtLabel')}
              </p>
              <p className="text-sm leading-relaxed text-text-secondary">
                {formatDateTime(i18n.language, bugReport.recordedAt)}
              </p>
            </div>
            <div className="grid min-h-0 gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
                {t('admin.replays.player.durationLabel')}
              </p>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-text-secondary">
                {formatReplayTime(bugReport.durationMs)}
              </p>
            </div>
            <div className="grid min-h-0 gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
                {t('admin.replays.player.reporterLabel')}
              </p>
              <p className="text-sm font-medium leading-relaxed text-text-primary">
                {bugReport.reportedByName}
              </p>
            </div>
            <div className="grid min-h-0 gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
                {t('admin.replays.player.userAgentLabel')}
              </p>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-text-secondary">
                {bugReport.userAgent.length > 0
                  ? bugReport.userAgent
                  : t('admin.replays.player.userAgentEmpty')}
              </p>
            </div>
          </div>
        </DialogWrapper>
      ) : null}
    </>
  );
}
