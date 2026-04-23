import { memo } from 'react';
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
import { cn } from '@/utils/common/cn';

export interface SessionReplayTransportControlsProps {
  isPlaying: boolean;
  onRestart: () => void;
  onTogglePlay: () => void;
}

export const SessionReplayTransportControls = memo(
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
