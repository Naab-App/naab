import { lazy, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import 'rrweb/dist/rrweb.min.css';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { NotFound } from '@/components/core/not-found';
import { SessionReplayPlayerBar } from '@/components/pages/session-replay/session-replay-player-bar';
import { useSessionReplay } from '@/hooks/pages/session-replay/session-replay';
import '@/pages/session-replay/session-replay-rrweb-overrides.css';

const loadSessionReplayAddBookmarkDialogModule = () =>
  import('@/components/dialogts/pages/session-replay/session-replay-dialog/session-replay-add-bookmark-dialog');

const LazySessionReplayAddBookmarkDialog = lazy(() =>
  loadSessionReplayAddBookmarkDialogModule().then((module) => ({
    default: module.SessionReplayAddBookmarkDialog
  }))
);

export function SessionReplayPage() {
  const { t } = useTranslation();
  const sessionReplay = useSessionReplay();

  if (sessionReplay.status.isInvalidSessionReplayId) {
    return <NotFound />;
  }

  let content: ReactNode;

  if (sessionReplay.status.isLoadingReplay) {
    content = (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <p className="text-sm text-white/70">
          {t('admin.replays.detail.loadingReplay')}
        </p>
      </div>
    );
  } else if (sessionReplay.status.hasNoReplayAttachment) {
    content = (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <p className="text-sm text-white/70">
          {t('admin.replays.detail.noRecording')}
        </p>
      </div>
    );
  } else if (sessionReplay.status.hasReplayError) {
    content = (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <p className="text-sm text-white/70">
          {t('admin.replays.detail.replayError')}
        </p>
      </div>
    );
  } else {
    content = (
      <div
        className="relative flex min-h-0 min-w-0 w-full flex-1 flex-col"
        dir="ltr"
      >
        <div
          ref={sessionReplay.refs.replayHostRef}
          className="h-full w-full min-w-0 cursor-pointer overflow-hidden"
          role="button"
          tabIndex={-1}
          onClick={sessionReplay.handleReplaySurfaceClick}
        >
          <div className="flex h-full w-full min-w-0 items-center justify-center">
            <div
              ref={sessionReplay.refs.replayRootRef}
              className="min-w-0 shrink-0 overflow-hidden"
            />
          </div>
        </div>
        {sessionReplay.status.hasPlayerBar ? (
          <SessionReplayPlayerBar sessionReplay={sessionReplay} />
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex h-dvh min-h-0 w-full flex-col bg-black">
      <DeferredLazyRender
        isOpen={sessionReplay.bookmarkDialogOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadSessionReplayAddBookmarkDialogModule}
        warmMountAfterIdle
      >
        <LazySessionReplayAddBookmarkDialog
          open={sessionReplay.bookmarkDialogOpen}
          onOpenChange={sessionReplay.handleBookmarkDialogOpenChange}
          onSubmit={sessionReplay.submitReplayBookmark}
          isSubmitting={sessionReplay.isReplayBookmarkSubmitting}
        />
      </DeferredLazyRender>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{content}</div>
    </div>
  );
}
