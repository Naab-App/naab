import {
  type MutableRefObject,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  ConvexBugReportDetail,
  ConvexReplayBookmark
} from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useSession } from '@/lib/convex/data/auth';
import { useMutation, useQuery } from '@/lib/convex/hooks';
import { handleError } from '@/lib/errors';
import type { eventWithTime } from '@rrweb/types';
import { useHotkey } from '@tanstack/react-hotkeys';
import { getRouteApi } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { EventType, Replayer } from 'rrweb';
import { toast } from 'sonner';
import { SESSION_RECORDING_RRWEB_BLOCK_CLASS } from '@/constants/core/session-recording-rrweb-block';
import {
  BUG_REPORT_ID_PATTERN,
  DEFAULT_SESSION_REPLAY_VIEWPORT
} from '@/constants/pages/session-replay';
import { applyPageDocumentTitle } from '@/utils/core/page-document-title';
import { isReplayBookmarkTooCloseToExisting } from '@/utils/pages/session-replay/replay-bookmark-separation';

const routeApi = getRouteApi('/session-replay/$sessionReplayId');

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
        : DEFAULT_SESSION_REPLAY_VIEWPORT.width;
    const height =
      typeof data.height === 'number' && data.height > 0
        ? data.height
        : DEFAULT_SESSION_REPLAY_VIEWPORT.height;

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
      width: DEFAULT_SESSION_REPLAY_VIEWPORT.width,
      height: DEFAULT_SESSION_REPLAY_VIEWPORT.height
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

  return DEFAULT_SESSION_REPLAY_VIEWPORT;
}

export interface SessionReplayHook {
  bookmarkDialogOpen: boolean;
  bugReport: ConvexBugReportDetail | undefined;
  handleBookmarkDialogOpenChange: (open: boolean) => void;
  handleReplaySurfaceClick: () => void;
  isPlayerBarHotkeysEnabled: boolean;
  isReplayBookmarkSubmitting: boolean;
  replayer: Replayer | null;
  refs: {
    replayHostRef: RefObject<HTMLDivElement | null>;
    replayRootRef: RefObject<HTMLDivElement | null>;
    seekTrackRef: RefObject<HTMLDivElement | null>;
  };
  replayBookmarks: ConvexReplayBookmark[];
  sessionReplayId: string;
  status: {
    hasNoReplayAttachment: boolean;
    hasPlayerBar: boolean;
    hasReplayError: boolean;
    isInvalidSessionReplayId: boolean;
    isLoadingReplay: boolean;
  };
  submitReplayBookmark: (input: { description: string; title: string }) => void;
  togglePlaybackRef: MutableRefObject<(() => void) | null>;
  totalDurationMs: number;
}

export function useSessionReplay(): SessionReplayHook {
  const { t } = useTranslation();
  const params = routeApi.useParams();
  const sessionReplayId = params.sessionReplayId;
  const isValidSessionReplayId = BUG_REPORT_ID_PATTERN.test(sessionReplayId);
  const session = useSession();
  const clinicId = session.data?.session?.activeOrganizationId;

  useEffect(() => {
    const app = t('common.appName');
    applyPageDocumentTitle(t('admin.replays.documentTitle'), app);
  }, [t]);

  const replayUrlData = useQuery(
    convexApi.bugReports.getReplayUrl,
    isValidSessionReplayId ? { bugReportId: sessionReplayId } : 'skip'
  );
  const replayUrl = replayUrlData?.url;
  const hasNoReplayAttachment = !!(
    isValidSessionReplayId &&
    replayUrlData !== undefined &&
    replayUrl === null
  );

  const bugReport = useQuery(
    convexApi.bugReports.get,
    isValidSessionReplayId && !!clinicId
      ? { clinicId: clinicId as string, bugReportId: sessionReplayId }
      : 'skip'
  );

  const replayBookmarksData = useQuery(
    convexApi.bugReports.listReplayBookmarks,
    isValidSessionReplayId ? { bugReportId: sessionReplayId } : 'skip'
  );

  const createReplayBookmarkMutation = useMutation(
    convexApi.bugReports.createReplayBookmark
  );
  const [isBookmarkSubmitting, setIsBookmarkSubmitting] = useState(false);

  const [replayJsonPayload, setReplayJsonPayload] = useState<unknown>(null);
  const [isReplayJsonLoading, setIsReplayJsonLoading] = useState(false);
  const [replayJsonError, setReplayJsonError] = useState(false);

  const shouldFetchReplayJson = !!(
    isValidSessionReplayId &&
    replayUrlData !== undefined &&
    typeof replayUrl === 'string' &&
    replayUrl.length > 0
  );

  useEffect(() => {
    if (!shouldFetchReplayJson || !replayUrl) {
      setReplayJsonPayload(null);
      setReplayJsonError(false);
      setIsReplayJsonLoading(false);

      return;
    }

    let cancelled = false;
    setIsReplayJsonLoading(true);
    setReplayJsonError(false);

    void (async () => {
      try {
        const response = await fetch(replayUrl);
        if (!response.ok) {
          throw new Error('replay fetch failed');
        }
        const json = (await response.json()) as unknown;
        if (!cancelled) {
          setReplayJsonPayload(json);
        }
      } catch {
        if (!cancelled) {
          setReplayJsonError(true);
          setReplayJsonPayload(null);
        }
      } finally {
        if (!cancelled) {
          setIsReplayJsonLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [shouldFetchReplayJson, replayUrl, sessionReplayId]);

  const events = useMemo(
    () => (replayJsonPayload ? extractReplayEvents(replayJsonPayload) : null),
    [replayJsonPayload]
  );

  const preparedReplayEvents = useMemo(
    () => (events?.length ? prepareReplayerEvents(events) : null),
    [events]
  );

  const replayViewport = useMemo(
    () =>
      preparedReplayEvents?.length
        ? getReplayViewport(preparedReplayEvents)
        : DEFAULT_SESSION_REPLAY_VIEWPORT,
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
  const [bookmarkDialogOpen, setBookmarkDialogOpen] = useState(false);

  const isLoadingReplay = !!(
    isValidSessionReplayId &&
    !hasNoReplayAttachment &&
    (replayUrlData === undefined || isReplayJsonLoading)
  );

  const hasReplayError = !!(
    isValidSessionReplayId &&
    !hasNoReplayAttachment &&
    !isLoadingReplay &&
    (replayJsonError || !preparedReplayEvents?.length)
  );

  const hasPlayerBar = !!(
    replayerInstance &&
    totalDurationMs > 0 &&
    !hasReplayError
  );

  const isPlayerBarHotkeysEnabled = !!(
    isValidSessionReplayId &&
    preparedReplayEvents?.length &&
    replayerInstance &&
    totalDurationMs > 0
  );

  const canAddReplayBookmarks = !!session.data;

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
    (offsetMs: number): 'no_track' | 'ok' | 'too_close' => {
      const trackWidthPx = seekTrackRef.current?.offsetWidth ?? 0;
      if (trackWidthPx <= 0) {
        return 'no_track';
      }
      const bookmarks = replayBookmarksData?.bookmarks ?? [];
      if (
        isReplayBookmarkTooCloseToExisting({
          bookmarks,
          newOffsetMs: offsetMs,
          totalDurationMs,
          trackWidthPx
        })
      ) {
        return 'too_close';
      }

      return 'ok';
    },
    [replayBookmarksData?.bookmarks, totalDurationMs]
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

  const submitReplayBookmark = useCallback(
    (input: { description: string; title: string }) => {
      if (!replayerInstance) {
        return;
      }
      const activeClinicId = session.data?.session?.activeOrganizationId;
      if (!activeClinicId) {
        toast.error(t('errors.default'));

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
      setIsBookmarkSubmitting(true);
      void (async () => {
        try {
          await createReplayBookmarkMutation({
            bugReportId: sessionReplayId,
            clinicId: activeClinicId,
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
      replayerInstance,
      session.data?.session?.activeOrganizationId,
      sessionReplayId,
      t,
      validateBookmarkPlacement
    ]
  );

  const handleReplaySurfaceClick = useCallback(() => {
    togglePlaybackRef.current?.();
  }, []);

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
    conflictBehavior: 'allow',
    enabled:
      isPlayerBarHotkeysEnabled && canAddReplayBookmarks && bookmarkDialogOpen,
    ignoreInputs: false,
    preventDefault: true
  });

  useHotkey({ key: 'B', ctrl: true }, openBookmarkDialogHotkey, {
    conflictBehavior: 'allow',
    enabled:
      isPlayerBarHotkeysEnabled && canAddReplayBookmarks && !bookmarkDialogOpen,
    ignoreInputs: true,
    preventDefault: true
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
      blockClass: SESSION_RECORDING_RRWEB_BLOCK_CLASS,
      insertStyleRules: [
        `.${SESSION_RECORDING_RRWEB_BLOCK_CLASS}{display:none!important;visibility:hidden!important}`
      ],
      mouseTail: false,
      root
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

  return {
    bookmarkDialogOpen,
    bugReport,
    handleBookmarkDialogOpenChange,
    handleReplaySurfaceClick,
    isPlayerBarHotkeysEnabled,
    isReplayBookmarkSubmitting: isBookmarkSubmitting,
    replayer: replayerInstance,
    refs: {
      replayHostRef,
      replayRootRef,
      seekTrackRef
    },
    replayBookmarks: replayBookmarksData?.bookmarks ?? [],
    sessionReplayId,
    status: {
      hasNoReplayAttachment,
      hasPlayerBar,
      hasReplayError,
      isInvalidSessionReplayId: !isValidSessionReplayId,
      isLoadingReplay
    },
    submitReplayBookmark,
    togglePlaybackRef,
    totalDurationMs
  };
}
