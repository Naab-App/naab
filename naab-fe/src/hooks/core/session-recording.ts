import { useCallback, useEffect, useRef, useState } from 'react';
import type { eventWithTime } from '@rrweb/types';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { useSession } from '@/lib/convex/data/auth';
import { asConvexId, castConvexArgs } from '@/lib/convex/ids';
import { uploadFileToS3PresignedUrl } from '@/lib/convex/storage';
import { handleError } from '@/lib/errors';
import type { FunctionArgs } from 'convex/server';
import { useTranslation } from 'react-i18next';
import { record } from 'rrweb';
import { toast } from 'sonner';
import { useShallow } from 'zustand/react/shallow';
import { SESSION_RECORDING_RRWEB_BLOCK_CLASS } from '@/constants/core/session-recording-rrweb-block';
import { useSessionRecordingStore } from '@/stores/session-recording';
import {
  getKeyboardEventTarget,
  isTextLikeKeyboardElement
} from '@/utils/common/keyboard-event-target';

const BUG_REPORT_REPLAY_CONTENT_TYPE = 'application/json' as const;
type BugReportCreateArgs = FunctionArgs<typeof convexApi.bugReports.create>;
type BugReportUploadUrlArgs = FunctionArgs<
  typeof convexApi.bugReports.generateUploadUrl
>;

type BugReportClientContext = Pick<
  BugReportCreateArgs,
  'clinicId' | 'title' | 'description' | 'currentUrl' | 'userAgent'
>;

function getConvexClient() {
  if (!convexClient) throw new Error('Convex client is not configured');

  return convexClient;
}

function buildBugReportClientContext(
  organizationId: string,
  title: string,
  description: string
): BugReportClientContext {
  return {
    clinicId: asConvexId('clinics', organizationId),
    title,
    description: description.length > 0 ? description : null,
    currentUrl: window.location.href,
    userAgent: navigator.userAgent
  };
}

function buildReplayFile(
  title: string,
  description: string,
  recordingStartedAt: number,
  events: eventWithTime[]
): File {
  const durationMs = Math.max(0, Date.now() - recordingStartedAt);
  const recordedAt = new Date(recordingStartedAt).toISOString();

  return new File(
    [
      JSON.stringify({
        title,
        description,
        recordedAt,
        duration: durationMs,
        userAgent: navigator.userAgent,
        url: window.location.href,
        events
      })
    ],
    'session-recording.json',
    { type: BUG_REPORT_REPLAY_CONTENT_TYPE }
  );
}

async function createBugReportWithoutReplay(
  context: BugReportClientContext
): Promise<void> {
  await getConvexClient().mutation(
    convexApi.bugReports.create,
    castConvexArgs<BugReportCreateArgs>({
      ...context,
      recordedAt: new Date().toISOString(),
      durationMs: 0,
      eventCount: 0
    })
  );
}

async function createBugReportWithReplay(
  context: BugReportClientContext,
  recordingStartedAt: number,
  description: string,
  events: eventWithTime[]
): Promise<void> {
  const durationMs = Math.max(0, Date.now() - recordingStartedAt);
  const recordedAt = new Date(recordingStartedAt).toISOString();
  const replayFile = buildReplayFile(
    context.title,
    description,
    recordingStartedAt,
    events
  );
  const client = getConvexClient();
  const upload = await client.action(
    convexApi.bugReports.generateUploadUrl,
    castConvexArgs<BugReportUploadUrlArgs>({
      clinicId: context.clinicId,
      contentType: BUG_REPORT_REPLAY_CONTENT_TYPE
    })
  );

  await uploadFileToS3PresignedUrl(
    upload.uploadUrl,
    replayFile,
    BUG_REPORT_REPLAY_CONTENT_TYPE
  );
  await client.mutation(
    convexApi.bugReports.create,
    castConvexArgs<BugReportCreateArgs>({
      ...context,
      recordedAt,
      durationMs,
      eventCount: events.length,
      storageId: upload.storageId,
      replayContentType: BUG_REPORT_REPLAY_CONTENT_TYPE,
      replaySizeBytes: replayFile.size
    })
  );
}

export function useSessionRecording() {
  const { t } = useTranslation();
  const session = useSession();
  const {
    status,
    startedAt,
    pendingReplay,
    beginRecording,
    attachStopFn,
    stopRecording,
    openSubmitDialogWithoutRecording,
    reset
  } = useSessionRecordingStore(
    useShallow((state) => ({
      status: state.status,
      startedAt: state.startedAt,
      pendingReplay: state.pendingReplay,
      beginRecording: state.beginRecording,
      attachStopFn: state.attachStopFn,
      stopRecording: state.stopRecording,
      openSubmitDialogWithoutRecording: state.openSubmitDialogWithoutRecording,
      reset: state.reset
    }))
  );
  const [elapsed, setElapsed] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitInFlightRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (store.status !== 'recording' || !store.startedAt) {
      if (timerRef.current) clearInterval(timerRef.current);
      if (store.status === 'idle') setElapsed(0);

      return;
    }

    const tick = () => {
      setElapsed(Math.floor((Date.now() - store.startedAt!) / 1000));
    };

    tick();
    timerRef.current = setInterval(tick, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [store.startedAt, store.status]);

  const toggleRecording = useCallback(() => {
    const currentStatus = useSessionRecordingStore.getState().status;

    if (currentStatus === 'idle') {
      try {
        beginRecording();
        const stopFn = record({
          blockClass: SESSION_RECORDING_RRWEB_BLOCK_CLASS,
          emit: (event) => {
            useSessionRecordingStore.getState().addEvent(event);
          }
        });

        if (stopFn) attachStopFn(stopFn);
        else {
          reset();
          toast.error(t('errors.default'));
        }
      } catch {
        reset();
        toast.error(t('errors.default'));
      }

      return;
    }

    if (currentStatus === 'recording') stopRecording();
  }, [attachStopFn, beginRecording, reset, stopRecording, t]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        store.status === 'submitting' ||
        !(event.ctrlKey || event.metaKey) ||
        event.code !== 'KeyB' ||
        event.repeat ||
        event.isComposing ||
        isTextLikeKeyboardElement(getKeyboardEventTarget(event))
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      if (event.shiftKey) {
        if (status !== 'recording') {
          openSubmitDialogWithoutRecording();
        }

        return;
      }

      toggleRecording();
    };

    window.addEventListener('keydown', onKeyDown, true);

    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [openSubmitDialogWithoutRecording, status, toggleRecording]);

  const submitRecording = useCallback(
    (title: string, description: string) => {
      if (submitInFlightRef.current) return;

      const organizationId = session.data?.session?.activeOrganizationId;
      if (!organizationId) {
        toast.error(t('errors.default'));

        return;
      }

      const recordingState = useSessionRecordingStore.getState();
      const context = buildBugReportClientContext(
        organizationId,
        title,
        description
      );

      submitInFlightRef.current = true;
      setIsSubmitting(true);

      void (async () => {
        try {
          if (recordingState.pendingReplay) {
            await createBugReportWithReplay(
              context,
              recordingState.startedAt ?? Date.now(),
              description,
              recordingState.getEventsSnapshot()
            );
          } else {
            await createBugReportWithoutReplay(context);
          }

          reset();
          toast.defaultLayer.success(t('sessionRecording.toast.submitted'), {
            duration: 8000
          });
        } catch (error) {
          handleError(error, { forceToast: true });
        } finally {
          submitInFlightRef.current = false;
          setIsSubmitting(false);
        }
      })();
    },
    [reset, session.data?.session?.activeOrganizationId, t]
  );

  return {
    status,
    isSubmitting,
    elapsed,
    startedAt,
    toggleRecording,
    stopRecording,
    submitRecording,
    reset,
    pendingReplay
  };
}
