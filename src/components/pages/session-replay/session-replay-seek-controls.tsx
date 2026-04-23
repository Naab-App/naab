import { useTranslation } from 'react-i18next';
import type { SessionReplayHook } from '@/hooks/pages/session-replay/session-replay';
import type { SessionReplayPlayerBarHook } from '@/hooks/pages/session-replay/session-replay-player-bar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common/cn';
import { tSessionReplay } from '@/utils/pages/session-replay/session-replay-i18n';

interface SessionReplaySeekControlsProps {
  sessionReplay: SessionReplayHook;
  playerBar: SessionReplayPlayerBarHook;
}

export function SessionReplaySeekControls(
  props: SessionReplaySeekControlsProps
) {
  const { t } = useTranslation();

  return (
    <>
      <p className="min-w-0 shrink-0 font-mono text-[10px] font-medium leading-tight tabular-nums text-text-secondary sm:text-[11px]">
        <span
          ref={props.playerBar.timePrimaryRef}
          className="text-text-primary"
        >
          {!props.playerBar.isScrubbing
            ? props.playerBar.currentTimeText
            : null}
        </span>
        <span className="mx-0.5 text-text-tertiary">/</span>
        <span>{props.playerBar.totalTimeText}</span>
      </p>
      <div
        ref={props.sessionReplay.refs.seekTrackRef}
        className="group/slider relative h-10 min-h-10 min-w-24 flex-1 px-0.5 sm:min-w-32"
      >
        <div className="pointer-events-none absolute inset-0 z-[2]">
          {props.playerBar.bookmarkMarkers.map((bookmarkMarker) => (
            <Tooltip key={bookmarkMarker.id} allowTriggerPress>
              <TooltipTrigger
                delay={0}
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
                    style={{ left: `${bookmarkMarker.left}%` }}
                    aria-label={bookmarkMarker.title}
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
                <p className="font-medium leading-snug">
                  {bookmarkMarker.title}
                </p>
                {bookmarkMarker.description ? (
                  <p className="mt-1 text-sm leading-snug text-text-secondary">
                    {bookmarkMarker.description}
                  </p>
                ) : null}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
        <input
          ref={props.playerBar.rangeRef}
          type="range"
          aria-label={tSessionReplay(t, 'admin.replays.player.seekLabel')}
          aria-valuetext={props.playerBar.rangeValueText}
          className={cn(
            'relative z-[1] h-10 w-full cursor-pointer appearance-none bg-transparent',
            'opacity-90 transition-opacity duration-200 group-hover/slider:opacity-100',
            '[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-primary/20',
            '[&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-primary/20',
            '[&::-webkit-slider-thumb]:-mt-1.5 [&::-webkit-slider-thumb]:box-border [&::-webkit-slider-thumb]:size-4.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-primary/50 [&::-webkit-slider-thumb]:bg-background [&::-webkit-slider-thumb]:shadow-sm',
            '[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-4.5 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-primary/50 [&::-moz-range-thumb]:bg-background'
          )}
          defaultValue={props.playerBar.initialRangeValue}
          max={Math.max(Math.round(props.playerBar.totalDurationMs), 1)}
          min={0}
          step={1}
          onBlur={props.playerBar.handleRangeBlur}
          onInput={props.playerBar.handleRangeInput}
          onPointerDown={props.playerBar.handleRangePointerDown}
        />
      </div>
    </>
  );
}
