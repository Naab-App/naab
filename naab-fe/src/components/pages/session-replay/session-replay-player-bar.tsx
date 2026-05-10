import { lazy } from 'react';
import { GaugeIcon, InfoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { Replayer } from 'rrweb';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { SessionReplaySeekControls } from '@/components/pages/session-replay/session-replay-seek-controls';
import { SessionReplayTransportControls } from '@/components/pages/session-replay/session-replay-transport-controls';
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
import type { SessionReplayHook } from '@/hooks/pages/session-replay/session-replay';
import { useSessionReplayPlayerBar } from '@/hooks/pages/session-replay/session-replay-player-bar';
import { cn } from '@/utils/common/cn';
import { formatDateTime } from '@/utils/common/date-format';
import { formatSessionReplayTime } from '@/utils/pages/session-replay/replay-time';

const loadDialogWrapperModule = () =>
  import('@/components/dialogts/common/dialog-wrapper/dialog-wrapper');

const LazyDialogWrapper = lazy(() =>
  loadDialogWrapperModule().then((module) => ({
    default: module.DialogWrapper
  }))
);

function formatSpeedOptionValue(value: number): string {
  if (!Number.isFinite(value)) {
    return String(value);
  }
  if (Number.isInteger(value)) {
    return String(value);
  }

  return value.toFixed(1);
}

function SessionReplayPlayerBarInner(props: {
  replayer: Replayer;
  sessionReplay: SessionReplayHook;
}) {
  const { t, i18n } = useTranslation();
  const { replayer, sessionReplay } = props;
  const playerBar = useSessionReplayPlayerBar({
    bugReport: sessionReplay.bugReport,
    isEnabled: sessionReplay.isPlayerBarHotkeysEnabled,
    replayer,
    replayBookmarks: sessionReplay.replayBookmarks,
    seekTrackRef: sessionReplay.refs.seekTrackRef,
    sessionReplayId: sessionReplay.sessionReplayId,
    togglePlaybackRef: sessionReplay.togglePlaybackRef,
    totalDurationMs: sessionReplay.totalDurationMs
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
          <SessionReplayTransportControls
            isPlaying={playerBar.isPlaying}
            onRestart={playerBar.restart}
            onTogglePlay={playerBar.togglePlay}
          />
          <SessionReplaySeekControls
            playerBar={playerBar}
            sessionReplay={sessionReplay}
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
            <div className="relative shrink-0">
              <Select
                value={String(playerBar.speed)}
                open={playerBar.speedMenuOpen}
                onOpenChange={playerBar.handleSpeedMenuOpenChange}
                onValueChange={playerBar.handleSpeedValueChange}
              >
                <SelectTrigger
                  size="sm"
                  showChevron={false}
                  className={cn(
                    'group relative h-8 w-8 min-h-8 min-w-8 shrink-0 justify-center gap-0 overflow-hidden rounded-lg border-0 bg-transparent p-0 shadow-none',
                    'text-text-secondary hover:bg-background-elevated data-[state=open]:bg-background-elevated',
                    playerBar.speedMenuOpen && 'bg-background-elevated',
                    'focus-visible:ring-0.4',
                    '[&>span]:flex [&>span]:size-full [&>span]:min-w-0 [&>span]:items-center [&>span]:justify-center [&>span]:border-0 [&>span]:p-0',
                    '**:data-[slot=select-value]:pointer-events-none **:data-[slot=select-value]:absolute **:data-[slot=select-value]:inset-0 **:data-[slot=select-value]:size-0 **:data-[slot=select-value]:min-w-0 **:data-[slot=select-value]:overflow-hidden **:data-[slot=select-value]:border-0 **:data-[slot=select-value]:p-0 **:data-[slot=select-value]:opacity-0'
                  )}
                >
                  <div className="flex size-full items-center justify-center">
                    <SelectValue />
                    <GaugeIcon
                      className={cn(
                        'pointer-events-none relative z-1 size-5 shrink-0 text-text-secondary transition-colors duration-200',
                        'group-hover:text-primary group-data-[state=open]:text-primary',
                        playerBar.speedMenuOpen && 'text-primary'
                      )}
                      weight="duotone"
                    />
                  </div>
                </SelectTrigger>
                <SelectContent
                  side="top"
                  align="center"
                  position="popper"
                  matchTriggerWidth={false}
                  className="z-60"
                >
                  {playerBar.speedOptions.map((option) => (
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
      <DeferredLazyRender
        isOpen={!!playerBar.bugReport && playerBar.bugInfoOpen}
        keepMountedAfterOpen
        preloadAfterIdle={!!playerBar.bugReport}
        preloadModule={loadDialogWrapperModule}
        warmMountAfterIdle={!!playerBar.bugReport}
      >
        {playerBar.bugReport ? (
          <LazyDialogWrapper
            open={playerBar.bugInfoOpen}
            onOpenChange={playerBar.handleBugInfoOpenChange}
            title={playerBar.bugReport.title}
            icon={InfoIcon}
            hideFooter
            maxWidth="max-w-lg"
            contentClassName="max-h-[85dvh]"
            bodyClassName="gap-0 pb-0"
          >
            <div className="flex max-h-[min(70dvh,40rem)] flex-col gap-6 overflow-y-auto px-6 pb-6">
              <div className="md:hidden shrink-0">
                <p className="text-lg font-semibold leading-snug text-text-primary">
                  {playerBar.bugReport.title}
                </p>
              </div>
              <div className="grid min-h-0 gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
                  {t('admin.replays.player.bugDescriptionLabel')}
                </p>
                <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-text-secondary">
                  {playerBar.bugDescriptionText.length > 0
                    ? playerBar.bugDescriptionText
                    : t('admin.replays.player.noBugDescription')}
                </p>
              </div>
              <div className="grid min-h-0 gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
                  {t('admin.replays.player.recordedAtLabel')}
                </p>
                <p className="text-sm leading-relaxed text-text-secondary">
                  {formatDateTime(
                    i18n.language,
                    playerBar.bugReport.recordedAt
                  )}
                </p>
              </div>
              <div className="grid min-h-0 gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
                  {t('admin.replays.player.durationLabel')}
                </p>
                <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-text-secondary">
                  {formatSessionReplayTime(playerBar.bugReport.durationMs)}
                </p>
              </div>
              <div className="grid min-h-0 gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
                  {t('admin.replays.player.reporterLabel')}
                </p>
                <p className="text-sm font-medium leading-relaxed text-text-primary">
                  {playerBar.bugReport.reportedByName}
                </p>
              </div>
              <div className="grid min-h-0 gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
                  {t('admin.replays.player.userAgentLabel')}
                </p>
                <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-text-secondary">
                  {playerBar.bugReport.userAgent.length > 0
                    ? playerBar.bugReport.userAgent
                    : t('admin.replays.player.userAgentEmpty')}
                </p>
              </div>
            </div>
          </LazyDialogWrapper>
        ) : null}
      </DeferredLazyRender>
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
