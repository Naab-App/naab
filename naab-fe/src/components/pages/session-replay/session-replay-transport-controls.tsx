import {
  ArrowCounterClockwiseIcon,
  PauseIcon,
  PlayIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { SessionReplayPlayerBarHook } from '@/hooks/pages/session-replay/session-replay-player-bar';
import { cn } from '@/utils/common/cn';

interface SessionReplayTransportControlsProps {
  playerBar: SessionReplayPlayerBarHook;
}

export function SessionReplayTransportControls(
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
              tooltip={null}
              icon={ArrowCounterClockwiseIcon}
              iconProps={{
                className:
                  'size-5 shrink-0 transition-colors duration-200 group-hover:text-primary',
                weight: 'duotone'
              }}
              onClick={props.playerBar.restart}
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
                props.playerBar.isPlaying
                  ? 'text-text-secondary'
                  : 'text-primary'
              )}
              tooltip={null}
              icon={props.playerBar.isPlaying ? PauseIcon : PlayIcon}
              iconProps={{
                className: cn(
                  'size-5 shrink-0',
                  props.playerBar.isPlaying
                    ? 'transition-colors duration-200 group-hover:text-primary'
                    : 'transition-opacity duration-200 group-hover:opacity-90'
                ),
                weight: 'duotone'
              }}
              onClick={props.playerBar.togglePlay}
            />
          }
        />
        <TooltipContent positionerClassName="z-[60]">
          <span className="whitespace-nowrap">
            {props.playerBar.isPlaying
              ? t('admin.replays.player.pause')
              : t('admin.replays.player.play')}
          </span>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
