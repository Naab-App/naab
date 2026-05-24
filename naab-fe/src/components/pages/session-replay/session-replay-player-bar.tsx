import { InfoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { Replayer } from 'rrweb';
import { SessionReplayBugInfoDialog } from '@/components/pages/session-replay/session-replay-bug-info-dialog';
import { SessionReplaySeekControls } from '@/components/pages/session-replay/session-replay-seek-controls';
import { SessionReplaySpeedSelect } from '@/components/pages/session-replay/session-replay-speed-select';
import { SessionReplayTransportControls } from '@/components/pages/session-replay/session-replay-transport-controls';
import { IconButton } from '@/components/ui/icon-button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { SessionReplayHook } from '@/hooks/pages/session-replay/session-replay';
import { useSessionReplayPlayerBar } from '@/hooks/pages/session-replay/session-replay-player-bar';
import { cn } from '@/utils/common/cn';

function SessionReplayPlayerBarInner(props: {
  replayer: Replayer;
  sessionReplay: SessionReplayHook;
}) {
  const { t } = useTranslation();
  const playerBar = useSessionReplayPlayerBar({
    bugReport: props.sessionReplay.bugReport,
    isEnabled: props.sessionReplay.isPlayerBarHotkeysEnabled,
    replayer: props.replayer,
    replayBookmarks: props.sessionReplay.replayBookmarks,
    seekTrackRef: props.sessionReplay.refs.seekTrackRef,
    sessionReplayId: props.sessionReplay.sessionReplayId,
    togglePlaybackRef: props.sessionReplay.togglePlaybackRef,
    totalDurationMs: props.sessionReplay.totalDurationMs
  });

  return (
    <>
      <div
        className={cn(
          'pointer-events-auto fixed bottom-6 left-1/2 z-40 w-[min(56rem,calc(100%-2rem))]',
          '-translate-x-1/2 transition-[transform,opacity] duration-200 ease-out',
          playerBar.visible
            ? 'translate-y-0 opacity-100'
            : 'translate-y-[calc(100%+2.5rem)] opacity-0 pointer-events-none'
        )}
        dir="ltr"
      >
        <div
          className={cn(
            'flex min-h-11 items-center gap-2 rounded-xl border border-border-default bg-background-surface',
            'px-2 py-1.5 shadow-lg shadow-black/5 transition-shadow duration-200 sm:gap-3 sm:px-3 sm:py-2'
          )}
        >
          <SessionReplayTransportControls playerBar={playerBar} />
          <SessionReplaySeekControls
            playerBar={playerBar}
            sessionReplay={props.sessionReplay}
          />
          <div className="flex shrink-0 items-center gap-0.5">
            {playerBar.bugReport ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <IconButton
                      type="button"
                      variant="ghost"
                      size="iconSm"
                      className="group rounded-lg text-text-secondary hover:bg-background-elevated"
                      tooltip={null}
                      icon={InfoIcon}
                      iconProps={{
                        className:
                          'size-5 shrink-0 transition-colors duration-200 group-hover:text-primary',
                        weight: 'duotone'
                      }}
                      onClick={playerBar.openBugInfo}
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
            <SessionReplaySpeedSelect playerBar={playerBar} />
          </div>
        </div>
      </div>
      <SessionReplayBugInfoDialog playerBar={playerBar} />
    </>
  );
}

interface SessionReplayPlayerBarProps {
  sessionReplay: SessionReplayHook;
}

export function SessionReplayPlayerBar(props: SessionReplayPlayerBarProps) {
  if (!props.sessionReplay.replayer) {
    return null;
  }

  return (
    <SessionReplayPlayerBarInner
      replayer={props.sessionReplay.replayer}
      sessionReplay={props.sessionReplay}
    />
  );
}
