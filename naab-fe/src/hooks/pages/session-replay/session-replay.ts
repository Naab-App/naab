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
import { useQuery } from '@/lib/convex/hooks';
import { getRouteApi } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Replayer } from 'rrweb';
import { SESSION_RECORDING_RRWEB_BLOCK_CLASS } from '@/constants/core/session-recording-rrweb-block';
import {
  BUG_REPORT_ID_PATTERN,
  DEFAULT_SESSION_REPLAY_VIEWPORT
} from '@/constants/pages/session-replay';
import { useSessionReplayBookmarks } from '@/hooks/pages/session-replay/session-replay-bookmarks';
import { useReplayJsonFetch } from '@/hooks/pages/session-replay/use-replay-json-fetch';
import {
  extractReplayEvents,
  getReplayTotalDurationMs,
  getReplayViewport,
  prepareReplayerEvents
} from '@/utils/pages/session-replay/replay-events';
import { applySessionReplayLayout } from '@/utils/pages/session-replay/replay-layout';

const routeApi = getRouteApi('/session-replay/$sessionReplayId');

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
  const activeClinicId = session.data?.session?.activeOrganizationId;

  useEffect(() => {
    const app = t('common.appName');
    document.title = `${t('admin.replays.documentTitle')} | ${app}`;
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
    isValidSessionReplayId && !!activeClinicId
      ? { clinicId: activeClinicId, bugReportId: sessionReplayId }
      : 'skip'
  );

  const replayBookmarksData = useQuery(
    convexApi.bugReports.listReplayBookmarks,
    isValidSessionReplayId ? { bugReportId: sessionReplayId } : 'skip'
  );

  const replayFetchUrl =
    isValidSessionReplayId &&
    replayUrlData !== undefined &&
    typeof replayUrl === 'string' &&
    replayUrl.length > 0
      ? replayUrl
      : null;

  const { replayJsonPayload, isReplayJsonLoading, replayJsonError } =
    useReplayJsonFetch(replayFetchUrl);

  const preparedReplayEvents = useMemo(() => {
    if (!replayJsonPayload) {
      return null;
    }

    const events = extractReplayEvents(replayJsonPayload);

    return events?.length ? prepareReplayerEvents(events) : null;
  }, [replayJsonPayload]);

  const replayViewport = useMemo(
    () =>
      preparedReplayEvents?.length
        ? getReplayViewport(preparedReplayEvents)
        : DEFAULT_SESSION_REPLAY_VIEWPORT,
    [preparedReplayEvents]
  );

  const totalDurationMs = useMemo(
    () =>
      preparedReplayEvents?.length
        ? getReplayTotalDurationMs(preparedReplayEvents)
        : 0,
    [preparedReplayEvents]
  );

  const replayHostRef = useRef<HTMLDivElement>(null);
  const replayRootRef = useRef<HTMLDivElement>(null);
  const seekTrackRef = useRef<HTMLDivElement>(null);
  const replayerRef = useRef<Replayer | null>(null);
  const togglePlaybackRef = useRef<(() => void) | null>(null);
  const [replayerInstance, setReplayerInstance] = useState<Replayer | null>(
    null
  );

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

  const replayBookmarks = replayBookmarksData?.bookmarks ?? [];

  const bookmarks = useSessionReplayBookmarks({
    sessionReplayId,
    replayer: replayerInstance,
    seekTrackRef,
    replayBookmarks,
    totalDurationMs,
    activeClinicId,
    canAddReplayBookmarks: !!session.data,
    isPlayerBarHotkeysEnabled
  });

  const handleReplaySurfaceClick = useCallback(() => {
    togglePlaybackRef.current?.();
  }, []);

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
      applySessionReplayLayout({
        host,
        root,
        replayer,
        width: replayViewport.width,
        height: replayViewport.height
      });
    };

    const resizeObserver = new ResizeObserver(applyReplayLayout);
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
    bookmarkDialogOpen: bookmarks.bookmarkDialogOpen,
    bugReport,
    handleBookmarkDialogOpenChange: bookmarks.handleBookmarkDialogOpenChange,
    handleReplaySurfaceClick,
    isPlayerBarHotkeysEnabled,
    isReplayBookmarkSubmitting: bookmarks.isReplayBookmarkSubmitting,
    replayer: replayerInstance,
    refs: {
      replayHostRef,
      replayRootRef,
      seekTrackRef
    },
    replayBookmarks,
    sessionReplayId,
    status: {
      hasNoReplayAttachment,
      hasPlayerBar,
      hasReplayError,
      isInvalidSessionReplayId: !isValidSessionReplayId,
      isLoadingReplay
    },
    submitReplayBookmark: bookmarks.submitReplayBookmark,
    togglePlaybackRef,
    totalDurationMs
  };
}
