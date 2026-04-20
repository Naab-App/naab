import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { api } from '@/api';
import type { eventWithTime } from '@rrweb/types';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { EventType, Replayer } from 'rrweb';
import 'rrweb/dist/rrweb.min.css';
import { toast } from 'sonner';
import { NotFound } from '@/components/core/not-found';
import { SessionReplayAddBookmarkDialog } from '@/components/pages/session-replay/session-replay-add-bookmark-dialog';
import { SessionReplayPlayerBar } from '@/components/pages/session-replay/session-replay-player-bar';
import { SESSION_RECORDING_RRWEB_BLOCK_CLASS } from '@/constants/core/session-recording-rrweb-block';
import { useSession } from '@/hooks/common/session';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';
import { isReplayBookmarkTooCloseToExisting } from '@/utils/pages/session-replay/replay-bookmark-separation';

const routeApi = getRouteApi('/session-replay/$sessionReplayId');

const DEFAULT_REPLAY_VIEWPORT = { width: 1280, height: 720 };

const BUG_REPORT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function extractReplayEvents(payload: unknown): eventWithTime[] | null {
  if (Array.isArray(payload)) {
    return payload as eventWithTime[];
  }
  if (
    payload &&
    typeof payload === 'object' &&
    'events' in payload &&
    Array.isArray((payload as { events: unknown }).events)
  ) {
    return (payload as { events: eventWithTime[] }).events;
  }

  return null;
}

function prepareReplayerEvents(
  events: eventWithTime[]
): eventWithTime[] | null {
  const sorted = [...events].sort((a, b) => a.timestamp - b.timestamp);
  const hasFullSnapshot = sorted.some((e) => e.type === EventType.FullSnapshot);

  if (!sorted.length || !hasFullSnapshot) {
    return null;
  }

  const hasMeta = sorted.some((e) => e.type === EventType.Meta);
  const firstTs = sorted[0]?.timestamp ?? 0;

  const patched = sorted.map((e) => {
    if (e.type !== EventType.Meta) {
      return e;
    }
    const data = e.data as { href?: string; width?: number; height?: number };
    const width =
      typeof data.width === 'number' && data.width > 0
        ? data.width
        : DEFAULT_REPLAY_VIEWPORT.width;
    const height =
      typeof data.height === 'number' && data.height > 0
        ? data.height
        : DEFAULT_REPLAY_VIEWPORT.height;

    return {
      ...e,
      data: {
        href: typeof data.href === 'string' ? data.href : '',
        width,
        height
      }
    } as eventWithTime;
  });

  if (hasMeta) {
    return patched;
  }

  const syntheticMeta = {
    type: EventType.Meta,
    data: {
      href: '',
      width: DEFAULT_REPLAY_VIEWPORT.width,
      height: DEFAULT_REPLAY_VIEWPORT.height
    },
    timestamp: firstTs > 0 ? firstTs - 1 : 0
  } as eventWithTime;

  return [syntheticMeta, ...patched];
}

function getReplayViewport(events: eventWithTime[]): {
  width: number;
  height: number;
} {
  const metaEvent = events.find((event) => event.type === EventType.Meta);

  if (metaEvent?.type === EventType.Meta) {
    const data = metaEvent.data as { width?: number; height?: number };

    if (
      typeof data.width === 'number' &&
      data.width > 0 &&
      typeof data.height === 'number' &&
      data.height > 0
    ) {
      return {
        width: data.width,
        height: data.height
      };
    }
  }

  return DEFAULT_REPLAY_VIEWPORT;
}

export function SessionReplayPage() {
  const { t } = useTranslation();
  const params = routeApi.useParams();
  const sessionReplayId = params.sessionReplayId;
  const isValidSessionReplayId = BUG_REPORT_ID_PATTERN.test(sessionReplayId);

  useEffect(() => {
    const app = t('common.appName');
    document.title = `${t('admin.replays.documentTitle')} | ${app}`;
  }, [t]);

  const replayUrlQuery = api.bugReports.hooks.useGetBugReportReplayUrl(
    sessionReplayId,
    {
      enabled: isValidSessionReplayId
    }
  );

  const session = useSession();
  const bugReportQuery = api.bugReports.hooks.useGetBugReport(sessionReplayId, {
    enabled: isValidSessionReplayId
  });

  const replayBookmarksQuery =
    api.bugReports.hooks.useGetBugReportReplayBookmarks(sessionReplayId, {
      enabled: isValidSessionReplayId
    });
  const createReplayBookmark =
    api.bugReports.hooks.useCreateBugReportReplayBookmark(sessionReplayId);

  const replayUrl = replayUrlQuery.data?.url;

  const replayPayloadQuery = useQuery({
    queryKey: ['bug-reports', 'replay-json', sessionReplayId, replayUrl ?? ''],
    queryFn: async () => {
      if (!replayUrl) {
        throw new Error('missing replay url');
      }
      const response = await fetch(replayUrl);

      if (!response.ok) {
        throw new Error('replay fetch failed');
      }

      return response.json() as unknown;
    },
    enabled: Boolean(
      isValidSessionReplayId && replayUrl && replayUrlQuery.isSuccess
    ),
    staleTime: 0,
    gcTime: 0
  });

  const events = useMemo(
    () =>
      replayPayloadQuery.data
        ? extractReplayEvents(replayPayloadQuery.data)
        : null,
    [replayPayloadQuery.data]
  );

  const preparedReplayEvents = useMemo(
    () => (events?.length ? prepareReplayerEvents(events) : null),
    [events]
  );

  const replayViewport = useMemo(
    () =>
      preparedReplayEvents?.length
        ? getReplayViewport(preparedReplayEvents)
        : DEFAULT_REPLAY_VIEWPORT,
    [preparedReplayEvents]
  );

  const totalDurationMs = useMemo(() => {
    if (!preparedReplayEvents?.length) {
      return 0;
    }
    const ev = preparedReplayEvents;
    const firstTs = ev[0]?.timestamp ?? 0;
    const lastTs = ev[ev.length - 1]?.timestamp ?? 0;

    return Math.max(0, lastTs - firstTs);
  }, [preparedReplayEvents]);

  const replayHostRef = useRef<HTMLDivElement>(null);
  const replayRootRef = useRef<HTMLDivElement>(null);
  const seekTrackRef = useRef<HTMLDivElement>(null);
  const replayerRef = useRef<Replayer | null>(null);
  const togglePlaybackRef = useRef<(() => void) | null>(null);
  const [replayerInstance, setReplayerInstance] = useState<Replayer | null>(
    null
  );
  const [playerBarVisible, setPlayerBarVisible] = useState(true);
  const [bookmarkDialogOpen, setBookmarkDialogOpen] = useState(false);

  useEffect(() => {
    setPlayerBarVisible(true);
  }, [sessionReplayId]);

  const replayChromeActive = Boolean(
    isValidSessionReplayId &&
    preparedReplayEvents?.length &&
    replayerInstance &&
    totalDurationMs > 0
  );

  const canAddReplayBookmarks = Boolean(session.data);

  const handleBookmarkDialogOpenChange = useCallback(
    (open: boolean) => {
      if (open && replayerInstance) {
        replayerInstance.pause();
      }
      setBookmarkDialogOpen(open);
    },
    [replayerInstance]
  );

  const validateBookmarkPlacement = useCallback(
    (offsetMs: number): 'ok' | 'no_track' | 'too_close' => {
      const trackWidthPx = seekTrackRef.current?.offsetWidth ?? 0;
      if (trackWidthPx <= 0) {
        return 'no_track';
      }
      const bookmarks = replayBookmarksQuery.data?.bookmarks ?? [];
      if (
        isReplayBookmarkTooCloseToExisting({
          newOffsetMs: offsetMs,
          bookmarks,
          trackWidthPx,
          totalDurationMs
        })
      ) {
        return 'too_close';
      }

      return 'ok';
    },
    [replayBookmarksQuery.data?.bookmarks, totalDurationMs]
  );

  const tryOpenBookmarkDialog = useCallback(() => {
    if (!replayerInstance) {
      return;
    }

    const run = (): 'done' | 'retry' => {
      const offsetMs = Math.round(replayerInstance.getCurrentTime());
      const result = validateBookmarkPlacement(offsetMs);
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

    if (run() === 'done') {
      return;
    }

    requestAnimationFrame(() => {
      if (run() === 'done') {
        return;
      }
      requestAnimationFrame(() => {
        if (run() === 'done') {
          return;
        }
        toast.error(t('admin.replays.bookmarks.seekBarNotReady'));
      });
    });
  }, [
    handleBookmarkDialogOpenChange,
    replayerInstance,
    t,
    validateBookmarkPlacement
  ]);

  const handleSubmitReplayBookmark = useCallback(
    (input: { title: string; description: string }) => {
      if (!replayerInstance) {
        return;
      }

      const offsetMs = Math.round(replayerInstance.getCurrentTime());
      const placement = validateBookmarkPlacement(offsetMs);
      if (placement === 'no_track') {
        toast.error(t('admin.replays.bookmarks.seekBarNotReady'));

        return;
      }
      if (placement === 'too_close') {
        toast.error(t('admin.replays.bookmarks.tooCloseToExisting'));

        return;
      }

      createReplayBookmark.mutate(
        {
          offsetMs,
          title: input.title,
          description: input.description.length > 0 ? input.description : null
        },
        {
          onSuccess: () => {
            setBookmarkDialogOpen(false);
            toast.success(t('admin.replays.bookmarks.saveSuccess'));
          },
          onError: (error) => {
            const message = getApiErrorMessage(error);
            toast.error(
              message.length > 0
                ? message
                : t('admin.replays.bookmarks.saveError')
            );
          }
        }
      );
    },
    [createReplayBookmark, replayerInstance, t, validateBookmarkPlacement]
  );

  useHotkey(
    'H',
    (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }
      event.preventDefault();
      setPlayerBarVisible((v) => !v);
    },
    {
      enabled: replayChromeActive,
      ignoreInputs: true,
      preventDefault: false,
      conflictBehavior: 'allow'
    }
  );

  const closeBookmarkDialogHotkey = useCallback(
    (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }
      event.preventDefault();
      handleBookmarkDialogOpenChange(false);
    },
    [handleBookmarkDialogOpenChange]
  );

  const openBookmarkDialogHotkey = useCallback(
    (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }
      event.preventDefault();
      tryOpenBookmarkDialog();
    },
    [tryOpenBookmarkDialog]
  );

  useHotkey({ key: 'B', ctrl: true }, closeBookmarkDialogHotkey, {
    enabled: replayChromeActive && canAddReplayBookmarks && bookmarkDialogOpen,
    ignoreInputs: false,
    preventDefault: true,
    conflictBehavior: 'allow'
  });

  useHotkey({ key: 'B', ctrl: true }, openBookmarkDialogHotkey, {
    enabled: replayChromeActive && canAddReplayBookmarks && !bookmarkDialogOpen,
    ignoreInputs: true,
    preventDefault: true,
    conflictBehavior: 'allow'
  });

  useLayoutEffect(() => {
    if (
      !preparedReplayEvents?.length ||
      !replayHostRef.current ||
      !replayRootRef.current
    ) {
      return;
    }

    const host = replayHostRef.current;
    const root = replayRootRef.current;

    replayerRef.current?.destroy();
    root.replaceChildren();

    const replayer = new Replayer(preparedReplayEvents, {
      root,
      mouseTail: false,
      blockClass: SESSION_RECORDING_RRWEB_BLOCK_CLASS,
      insertStyleRules: [
        `.${SESSION_RECORDING_RRWEB_BLOCK_CLASS}{display:none!important;visibility:hidden!important}`
      ]
    });

    replayerRef.current = replayer;
    setReplayerInstance(replayer);

    const applyReplayLayout = () => {
      const width = replayViewport.width;
      const height = replayViewport.height;
      const availableWidth = Math.max(host.clientWidth, 1);
      const availableHeight = Math.max(host.clientHeight, 1);
      const scale = Math.min(availableWidth / width, availableHeight / height);
      const scaledWidth = width * scale;
      const scaledHeight = height * scale;

      root.style.width = `${scaledWidth}px`;
      root.style.height = `${scaledHeight}px`;
      replayer.wrapper.style.width = `${width}px`;
      replayer.wrapper.style.height = `${height}px`;
      replayer.wrapper.style.transform = `scale(${scale})`;
      replayer.wrapper.style.transformOrigin = 'top left';
      replayer.iframe.style.width = `${width}px`;
      replayer.iframe.style.height = `${height}px`;
      replayer.iframe.style.border = '0';
      replayer.iframe.style.pointerEvents = 'none';
    };

    const resizeObserver = new ResizeObserver(() => {
      applyReplayLayout();
    });

    resizeObserver.observe(host);
    applyReplayLayout();
    replayer.play();

    return () => {
      resizeObserver.disconnect();
      setReplayerInstance(null);
      replayer.destroy();
      replayerRef.current = null;
    };
  }, [preparedReplayEvents, replayViewport.height, replayViewport.width]);

  if (!isValidSessionReplayId) {
    return <NotFound />;
  }

  const content: ReactNode = (() => {
    if (replayUrlQuery.isLoading || replayPayloadQuery.isLoading) {
      return (
        <div className="flex min-h-0 flex-1 items-center justify-center p-6">
          <p className="text-sm text-white/70">
            {t('admin.replays.detail.loadingReplay')}
          </p>
        </div>
      );
    }

    if (
      replayUrlQuery.isError ||
      replayPayloadQuery.isError ||
      !preparedReplayEvents?.length
    ) {
      return (
        <div className="flex min-h-0 flex-1 items-center justify-center p-6">
          <p className="text-sm text-white/70">
            {t('admin.replays.detail.replayError')}
          </p>
        </div>
      );
    }

    return (
      <div
        className="relative flex min-h-0 min-w-0 w-full flex-1 flex-col"
        dir="ltr"
      >
        <div
          ref={replayHostRef}
          className="h-full w-full min-w-0 cursor-pointer overflow-hidden"
          role="button"
          tabIndex={-1}
          aria-label={t('admin.replays.player.clickToTogglePlayback')}
          onClick={() => togglePlaybackRef.current?.()}
        >
          <div className="flex h-full w-full min-w-0 items-center justify-center">
            <div
              ref={replayRootRef}
              className="min-w-0 shrink-0 overflow-hidden"
            />
          </div>
        </div>
        {replayerInstance && totalDurationMs > 0 ? (
          <SessionReplayPlayerBar
            replayer={replayerInstance}
            totalDurationMs={totalDurationMs}
            togglePlaybackRef={togglePlaybackRef}
            visible={playerBarVisible}
            replayBookmarks={replayBookmarksQuery.data?.bookmarks ?? []}
            bugReport={bugReportQuery.data}
            seekTrackRef={seekTrackRef}
          />
        ) : null}
      </div>
    );
  })();

  return (
    <div className="flex h-dvh min-h-0 w-full flex-col bg-black">
      <SessionReplayAddBookmarkDialog
        open={bookmarkDialogOpen}
        onOpenChange={handleBookmarkDialogOpenChange}
        onSubmit={handleSubmitReplayBookmark}
        isSubmitting={createReplayBookmark.isPending}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{content}</div>
    </div>
  );
}
