import { SessionReplayAddBookmarkDialog } from '@/components/dialogts/pages/session-replay/session-replay-dialog/session-replay-add-bookmark-dialog';
import type { useSessionReplay } from '@/hooks/pages/session-replay/session-replay';

interface SessionReplayDialogsProps {
  sessionReplay: ReturnType<typeof useSessionReplay>;
}

export function SessionReplayDialogs(props: SessionReplayDialogsProps) {
  return (
    <SessionReplayAddBookmarkDialog
      open={props.sessionReplay.bookmarkDialogOpen}
      onOpenChange={props.sessionReplay.handleBookmarkDialogOpenChange}
      onSubmit={props.sessionReplay.submitReplayBookmark}
      isSubmitting={props.sessionReplay.isReplayBookmarkSubmitting}
    />
  );
}
