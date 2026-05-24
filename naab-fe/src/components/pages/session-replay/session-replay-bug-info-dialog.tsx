import { InfoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import type { SessionReplayPlayerBarHook } from '@/hooks/pages/session-replay/session-replay-player-bar';
import { formatDateTime } from '@/utils/common/date-format';
import { formatSessionReplayTime } from '@/utils/pages/session-replay/replay-time';

interface SessionReplayBugInfoDialogProps {
  playerBar: SessionReplayPlayerBarHook;
}

export function SessionReplayBugInfoDialog(props: SessionReplayBugInfoDialogProps) {
  const { t, i18n } = useTranslation();
  const bugReport = props.playerBar.bugReport;

  if (!bugReport) {
    return null;
  }

  return (
    <DialogWrapper
      open={props.playerBar.bugInfoOpen}
      onOpenChange={props.playerBar.handleBugInfoOpenChange}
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
          <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-text-secondary">
            {props.playerBar.bugDescriptionText.length > 0
              ? props.playerBar.bugDescriptionText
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
          <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-text-secondary">
            {formatSessionReplayTime(bugReport.durationMs)}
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
          <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-text-secondary">
            {bugReport.userAgent.length > 0
              ? bugReport.userAgent
              : t('admin.replays.player.userAgentEmpty')}
          </p>
        </div>
      </div>
    </DialogWrapper>
  );
}
