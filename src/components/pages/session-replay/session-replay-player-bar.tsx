import {
  ArrowCounterClockwiseIcon,
  CaretDownIcon,
  CheckIcon,
  PauseIcon,
  PlayIcon
} from '@phosphor-icons/react';
import { useHotkey } from '@tanstack/react-hotkeys';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type MutableRefObject
} from 'react';
import { useTranslation } from 'react-i18next';
import { Replayer, ReplayerEvents } from 'rrweb';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/utils/common/cn';
import { hapticFromPointerEvent } from '@/utils/common/haptics';

const SPEED_OPTIONS = [0.5, 1, 1.5, 2] as const;

function formatReplayTime(ms: number): string {
  const t = Math.max(0, Math.floor(ms));
  const msPart = t % 1000;
  const totalSec = Math.floor(t / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const frac = `.${String(msPart).padStart(3, '0')}`;

  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${frac}`;
  }

  return `${m}:${String(s).padStart(2, '0')}${frac}`;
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

interface SessionReplayPlayerBarProps {
  replayer: Replayer;
  totalDurationMs: number;
  onPlaybackTimeMs?: (ms: number) => void;
  togglePlaybackRef?: MutableRefObject<(() => void) | null>;
  visible?: boolean;
}

export function SessionReplayPlayerBar(props: SessionReplayPlayerBarProps) {
  const {
    replayer,
    totalDurationMs,
    onPlaybackTimeMs,
    togglePlaybackRef,
    visible = true
  } = props;
  const { t } = useTranslation();

  const [currentMs, setCurrentMs] = useState(() => replayer.getCurrentTime());
  const [isPlaying, setIsPlaying] = useState(true);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubMs, setScrubMs] = useState<number | null>(null);
  const [speed, setSpeed] = useState(() => replayer.config.speed ?? 1);

  const wasPlayingBeforeScrubRef = useRef(true);
  const scrubInitRef = useRef(false);
  const scrubPreviewRafRef = useRef(0);
  const playbackEndedRef = useRef(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const speedMenuRef = useRef<HTMLDivElement>(null);
  const speedListboxId = useId();

  useEffect(() => {
    playbackEndedRef.current = false;
    setCurrentMs(Math.round(replayer.getCurrentTime()));
    setSpeed(replayer.config.speed ?? 1);
    setIsPlaying(true);
  }, [replayer]);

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
    if (!isPlaying || isScrubbing) {
      return;
    }

    let raf = 0;

    const tick = () => {
      setCurrentMs(Math.round(replayer.getCurrentTime()));
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
    };
  }, [isPlaying, isScrubbing, replayer]);

  useEffect(() => {
    if (!isScrubbing || scrubMs === null) {
      return;
    }

    cancelAnimationFrame(scrubPreviewRafRef.current);
    const target = scrubMs;
    scrubPreviewRafRef.current = requestAnimationFrame(() => {
      replayer.pause(target);
    });

    return () => {
      cancelAnimationFrame(scrubPreviewRafRef.current);
    };
  }, [isScrubbing, scrubMs, replayer]);

  const displayMs = scrubMs ?? currentMs;
  const sliderMax = Math.max(Math.round(totalDurationMs), 1);
  const sliderValue = Math.min(Math.round(displayMs), sliderMax);

  useEffect(() => {
    onPlaybackTimeMs?.(displayMs);
  }, [displayMs, onPlaybackTimeMs]);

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
      enabled: !speedMenuOpen,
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

  useEffect(() => {
    if (!speedMenuOpen) {
      return;
    }

    const onPointerDown = (event: PointerEvent) => {
      const el = speedMenuRef.current;
      if (el && !el.contains(event.target as Node)) {
        setSpeedMenuOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSpeedMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [speedMenuOpen]);

  const onSliderChange = useCallback(
    (value: number[]) => {
      const raw = value[0];
      if (raw === undefined) {
        return;
      }
      const next = Math.round(Math.min(Math.max(0, raw), sliderMax));
      if (!scrubInitRef.current) {
        scrubInitRef.current = true;
        wasPlayingBeforeScrubRef.current = isPlaying;
        if (isPlaying) {
          replayer.pause();
        }
        setIsScrubbing(true);
      }
      setScrubMs(next);
    },
    [isPlaying, replayer, sliderMax]
  );

  const onSliderCommit = useCallback(
    (value: number[]) => {
      const raw = value[0];
      scrubInitRef.current = false;
      cancelAnimationFrame(scrubPreviewRafRef.current);
      scrubPreviewRafRef.current = 0;

      if (raw === undefined) {
        setIsScrubbing(false);
        setScrubMs(null);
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

      setIsScrubbing(false);
      setScrubMs(null);
    },
    [replayer, sliderMax]
  );

  return (
    <div
      className={cn(
        'pointer-events-auto fixed bottom-6 left-1/2 z-100 w-[min(56rem,calc(100%-2rem))]',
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
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="iconSm"
            className="group rounded-lg text-text-secondary hover:bg-background-elevated"
            aria-label={t('admin.replays.player.restart')}
            onClick={restart}
          >
            <ArrowCounterClockwiseIcon
              className="size-5 shrink-0 transition-colors duration-200 group-hover:text-primary"
              weight="duotone"
            />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="iconSm"
            className={cn(
              'group rounded-lg hover:bg-background-elevated',
              isPlaying ? 'text-text-secondary' : 'text-primary'
            )}
            aria-label={
              isPlaying
                ? t('admin.replays.player.pause')
                : t('admin.replays.player.play')
            }
            onClick={togglePlay}
          >
            {isPlaying ? (
              <PauseIcon
                className="size-5 shrink-0 transition-colors duration-200 group-hover:text-primary"
                weight="duotone"
              />
            ) : (
              <PlayIcon
                className="size-5 shrink-0 transition-opacity duration-200 group-hover:opacity-90"
                weight="duotone"
              />
            )}
          </Button>
        </div>

        <p className="min-w-0 shrink-0 font-mono text-[10px] font-medium leading-tight tabular-nums text-text-secondary sm:text-[11px]">
          <span className="text-text-primary">{formatReplayTime(displayMs)}</span>
          <span className="mx-0.5 text-text-tertiary">/</span>
          <span>{formatReplayTime(totalDurationMs)}</span>
        </p>

        <div className="group/slider min-w-24 flex-1 px-0.5 sm:min-w-32">
          <Slider
            aria-label={t('admin.replays.player.seekLabel')}
            aria-valuetext={`${formatReplayTime(displayMs)} / ${formatReplayTime(totalDurationMs)}`}
            className="w-full transition-opacity duration-200 group-hover/slider:opacity-100 opacity-90"
            disablePositionTransition
            max={sliderMax}
            min={0}
            step={1}
            value={[sliderValue]}
            onValueChange={onSliderChange}
            onValueCommit={onSliderCommit}
          />
        </div>

        <div ref={speedMenuRef} className="relative shrink-0">
          <button
            type="button"
            aria-expanded={speedMenuOpen}
            aria-controls={speedListboxId}
            aria-haspopup="listbox"
            aria-label={t('admin.replays.player.speedLabel')}
            className={cn(
              'group flex h-8 min-h-8 w-auto min-w-13 cursor-pointer items-center justify-center gap-1 rounded-lg border border-transparent bg-transparent px-2.5 font-normal shadow-none outline-none transition-all duration-200',
              'hover:bg-background-elevated focus-visible:ring-0.4',
              speedMenuOpen && 'bg-background-elevated'
            )}
            onClick={() => setSpeedMenuOpen((open) => !open)}
          >
            <span className="shrink-0 text-sm font-normal tabular-nums leading-none text-text-secondary transition-colors group-hover:text-text-primary">
              {t('admin.replays.player.speedOption', {
                value: formatSpeedOptionValue(speed)
              })}
            </span>
            <CaretDownIcon
              className="size-4 shrink-0 opacity-50"
              weight="regular"
            />
          </button>
          {speedMenuOpen ? (
            <div
              id={speedListboxId}
              role="listbox"
              aria-label={t('admin.replays.player.speedLabel')}
              className={cn(
                'absolute bottom-full left-1/2 z-110 mb-1.5 min-w-32 max-h-[min(40dvh,20rem)] -translate-x-1/2 overflow-y-auto overflow-x-hidden',
                'rounded-lg border border-border-default bg-background-base p-1 shadow-md'
              )}
            >
              {SPEED_OPTIONS.map((option) => {
                const label = t('admin.replays.player.speedOption', {
                  value: formatSpeedOptionValue(option)
                });
                const isSelected = speed === option;

                return (
                  <button
                    key={option}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={cn(
                      'relative flex w-full cursor-pointer items-center gap-2 rounded-sm py-1.5 ps-2 pe-8 text-start text-sm text-text-secondary outline-none select-none transition-colors duration-200',
                      'hover:bg-background-subtle hover:text-text-primary',
                      isSelected && 'font-medium text-text-primary'
                    )}
                    onPointerDown={(e) => {
                      if (!e.defaultPrevented) {
                        hapticFromPointerEvent(e);
                      }
                    }}
                    onClick={() => {
                      applySpeed(option);
                      setSpeedMenuOpen(false);
                    }}
                  >
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    {isSelected ? (
                      <span className="pointer-events-none absolute end-2 flex size-3.5 items-center justify-center">
                        <CheckIcon className="size-4 text-current" weight="regular" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
