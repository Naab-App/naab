import { type RefObject, useCallback, useState } from 'react';
import type { ConvexReplayBookmark } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation } from '@/lib/convex/hooks';
import { handleError } from '@/lib/errors';
import type { Replayer } from 'rrweb';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { isReplayBookmarkTooCloseToExisting } from '@/utils/pages/session-replay/replay-bookmark-separation';

type BookmarkPlacement = 'no_track' | 'ok' | 'too_close';

interface UseSessionReplayBookmarksParams {
  sessionReplayId: string;
  replayer: Replayer | null;
  seekTrackRef: RefObject<HTMLDivElement | null>;
  replayBookmarks: ConvexReplayBookmark[];
  totalDurationMs: number;
  activeClinicId: string | undefined;
  canAddReplayBookmarks: boolean;
  isPlayerBarHotkeysEnabled: boolean;
}

export function useSessionReplayBookmarks(
  params: UseSessionReplayBookmarksParams
) {
  const { t } = useTranslation();
  const createReplayBookmarkMutation = useMutation(
    convexApi.bugReports.createReplayBookmark
  );
  const [bookmarkDialogOpen, setBookmarkDialogOpen] = useState(false);
  const [isBookmarkSubmitting, setIsBookmarkSubmitting] = useState(false);

  const validateBookmarkPlacement = useCallback(
    (offsetMs: number): BookmarkPlacement => {
      const trackWidthPx = params.seekTrackRef.current?.offsetWidth ?? 0;
      if (trackWidthPx <= 0) {
        return 'no_track';
      }
      if (
        isReplayBookmarkTooCloseToExisting({
          bookmarks: params.replayBookmarks,
          newOffsetMs: offsetMs,
          totalDurationMs: params.totalDurationMs,
          trackWidthPx
        })
      ) {
        return 'too_close';
      }

      return 'ok';
    },
    [params.replayBookmarks, params.seekTrackRef, params.totalDurationMs]
  );

  const handleBookmarkDialogOpenChange = useCallback(
    (open: boolean) => {
      if (open && params.replayer) {
        params.replayer.pause();
      }
      setBookmarkDialogOpen(open);
    },
    [params.replayer]
  );

  const runBookmarkPlacementCheck = useCallback((): BookmarkPlacement => {
    if (!params.replayer) {
      return 'no_track';
    }

    const offsetMs = Math.round(params.replayer.getCurrentTime());

    return validateBookmarkPlacement(offsetMs);
  }, [params.replayer, validateBookmarkPlacement]);

  const tryOpenBookmarkDialog = useCallback(() => {
    if (!params.replayer) {
      return;
    }

    const attemptOpen = (): 'done' | 'retry' => {
      const result = runBookmarkPlacementCheck();
      if (result === 'ok') {
        handleBookmarkDialogOpenChange(true);

        return 'done';
      }
      if (result === 'too_close') {
        toast.error(t('admin.replays.bookmarks.tooCloseToExisting'));

        return 'done';
      }

      return 'retry';
    };

    if (attemptOpen() === 'done') {
      return;
    }

    requestAnimationFrame(() => {
      if (attemptOpen() === 'done') {
        return;
      }
      requestAnimationFrame(() => {
        if (attemptOpen() === 'done') {
          return;
        }
        toast.error(t('admin.replays.bookmarks.seekBarNotReady'));
      });
    });
  }, [handleBookmarkDialogOpenChange, params.replayer, runBookmarkPlacementCheck, t]);

  const submitReplayBookmark = useCallback(
    (input: { description: string; title: string }) => {
      if (!params.replayer) {
        return;
      }
      if (!params.activeClinicId) {
        toast.error(t('errors.default'));

        return;
      }

      const offsetMs = Math.round(params.replayer.getCurrentTime());
      const placement = validateBookmarkPlacement(offsetMs);
      if (placement === 'no_track') {
        toast.error(t('admin.replays.bookmarks.seekBarNotReady'));

        return;
      }
      if (placement === 'too_close') {
        toast.error(t('admin.replays.bookmarks.tooCloseToExisting'));

        return;
      }

      setIsBookmarkSubmitting(true);
      void (async () => {
        try {
          await createReplayBookmarkMutation({
            bugReportId: params.sessionReplayId,
            clinicId: params.activeClinicId,
            description:
              input.description.length > 0 ? input.description : null,
            offsetMs,
            title: input.title
          });
          setBookmarkDialogOpen(false);
          toast.success(t('admin.replays.bookmarks.saveSuccess'));
        } catch (error) {
          handleError(error, { forceToast: true });
        } finally {
          setIsBookmarkSubmitting(false);
        }
      })();
    },
    [
      createReplayBookmarkMutation,
      params.activeClinicId,
      params.replayer,
      params.sessionReplayId,
      t,
      validateBookmarkPlacement
    ]
  );

  useHotkey(
    { key: 'B', ctrl: true },
    (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }
      event.preventDefault();
      handleBookmarkDialogOpenChange(false);
    },
    {
      conflictBehavior: 'allow',
      enabled:
        params.isPlayerBarHotkeysEnabled &&
        params.canAddReplayBookmarks &&
        bookmarkDialogOpen,
      ignoreInputs: false,
      preventDefault: true
    }
  );

  useHotkey(
    { key: 'B', ctrl: true },
    (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }
      event.preventDefault();
      tryOpenBookmarkDialog();
    },
    {
      conflictBehavior: 'allow',
      enabled:
        params.isPlayerBarHotkeysEnabled &&
        params.canAddReplayBookmarks &&
        !bookmarkDialogOpen,
      ignoreInputs: true,
      preventDefault: true
    }
  );

  return {
    bookmarkDialogOpen,
    handleBookmarkDialogOpenChange,
    isReplayBookmarkSubmitting: isBookmarkSubmitting,
    submitReplayBookmark,
    tryOpenBookmarkDialog
  };
}
