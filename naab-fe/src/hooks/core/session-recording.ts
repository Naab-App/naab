import { useCallback, useEffect, useRef, useState } from 'react';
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
import { SESSION_RECORDING_RRWEB_BLOCK_CLASS } from '@/constants/core/session-recording-rrweb-block';
import { useSessionRecordingStore } from '@/stores/session-recording';

const BUG_REPORT_REPLAY_CONTENT_TYPE = 'application/json' as const;
const NON_EDITABLE_INPUT_TYPES = new Set(['button', 'submit', 'reset']);
type BugReportCreateArgs = FunctionArgs<typeof convexApi.bugReports.create>;

function isEventTargetInEditableField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement) {
    return !NON_EDITABLE_INPUT_TYPES.has(target.type.toLowerCase());
  }

  return (
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable
  );
}

function requireConvexClient() {
  if (!convexClient) throw new Error('Convex client is not configured');

  return convexClient;
}

export function useSessionRecording() {
  const { t } = useTranslation();
  const session = useSession();
  const status = useSessionRecordingStore((s) => s.status);
  const startedAt = useSessionRecordingStore((s) => s.startedAt);
  const pendingReplay = useSessionRecordingStore((s) => s.pendingReplay);
  const beginRecording = useSessionRecordingStore((s) => s.beginRecording);
  const attachStopFn = useSessionRecordingStore((s) => s.attachStopFn);
  const stopRecording = useSessionRecordingStore((s) => s.stopRecording);
  const openSubmitDialogWithoutRecording = useSessionRecordingStore(
    (s) => s.openSubmitDialogWithoutRecording
  );
  const reset = useSessionRecordingStore((s) => s.reset);
  const [elapsed, setElapsed] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitInFlightRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (status !== 'recording' || !startedAt) {
      if (timerRef.current) clearInterval(timerRef.current);
      if (status === 'idle') setElapsed(0);

      return;
    }

    timerRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status, startedAt]);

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
        status === 'submitting' ||
        !(event.ctrlKey || event.metaKey) ||
        event.code !== 'KeyB' ||
        event.repeat ||
        event.isComposing ||
        isEventTargetInEditableField(event.target)
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      if (event.shiftKey) {
        if (status !== 'recording') openSubmitDialogWithoutRecording();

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

      submitInFlightRef.current = true;
      setIsSubmitting(true);

      const descriptionValue = description.length > 0 ? description : null;
      const clinicId = asConvexId('clinics', organizationId);
      const sharedCreateArgs = {
        clinicId,
        title,
        description: descriptionValue,
        currentUrl: window.location.href,
        userAgent: navigator.userAgent
      };

      const finishSubmit = () => {
        submitInFlightRef.current = false;
        setIsSubmitting(false);
      };

      const submitSuccess = () => {
        reset();
        toast.defaultLayer.success(t('sessionRecording.toast.submitted'), {
          duration: 8000
        });
      };

      const runSubmit = (task: () => Promise<void>) => {
        void (async () => {
          try {
            await task();
            submitSuccess();
          } catch (error) {
            handleError(error, { forceToast: true });
          } finally {
            finishSubmit();
          }
        })();
      };

      if (!useSessionRecordingStore.getState().pendingReplay) {
        runSubmit(async () => {
          await requireConvexClient().mutation(
            convexApi.bugReports.create,
            castConvexArgs<BugReportCreateArgs>({
              ...sharedCreateArgs,
              recordedAt: new Date().toISOString(),
              durationMs: 0,
              eventCount: 0
            })
          );
        });

        return;
      }

      const state = useSessionRecordingStore.getState();
      const events = state.getEventsSnapshot();
      const recordingStartedAt = startedAt ?? Date.now();
      const durationMs = Math.max(0, Date.now() - recordingStartedAt);
      const recordedAt = new Date(recordingStartedAt).toISOString();
      const replayFile = new File(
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

      runSubmit(async () => {
        const client = requireConvexClient();
        const upload = await client.action(
          convexApi.bugReports.generateUploadUrl,
          castConvexArgs<
            FunctionArgs<typeof convexApi.bugReports.generateUploadUrl>
          >({
            clinicId,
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
            ...sharedCreateArgs,
            recordedAt,
            durationMs,
            eventCount: events.length,
            storageId: upload.storageId,
            replayContentType: BUG_REPORT_REPLAY_CONTENT_TYPE,
            replaySizeBytes: replayFile.size
          })
        );
      });
    },
    [reset, session.data?.session?.activeOrganizationId, startedAt, t]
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
