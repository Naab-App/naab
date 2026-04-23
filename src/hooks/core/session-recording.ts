import { useCallback, useEffect, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';
import { uploadFileToConvexStorage } from '@/lib/convex/convex-storage-upload';
import { handleConvexError } from '@/lib/convex/errors';
import { useTranslation } from 'react-i18next';
import { record } from 'rrweb';
import { toast } from 'sonner';
import { SESSION_RECORDING_RRWEB_BLOCK_CLASS } from '@/constants/core/session-recording-rrweb-block';
import { useSession } from '@/hooks/common/session';
import { useSessionRecordingStore } from '@/stores/session-recording';

const BUG_REPORT_REPLAY_CONTENT_TYPE = 'application/json' as const;

function isEventTargetInEditableField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target instanceof HTMLInputElement) {
    const type = target.type.toLowerCase();
    if (type === 'button' || type === 'submit' || type === 'reset') {
      return false;
    }

    return true;
  }
  if (
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  ) {
    return true;
  }

  return target.isContentEditable;
}

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export function useSessionRecording() {
  const { t } = useTranslation();
  const session = useSession();
  const status = useSessionRecordingStore((s) => s.status);
  const startedAt = useSessionRecordingStore((s) => s.startedAt);
  const beginRecording = useSessionRecordingStore((s) => s.beginRecording);
  const attachStopFn = useSessionRecordingStore((s) => s.attachStopFn);
  const stopRecording = useSessionRecordingStore((s) => s.stopRecording);
  const reset = useSessionRecordingStore((s) => s.reset);
  const [elapsed, setElapsed] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitInFlightRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (status === 'recording' && startedAt) {
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startedAt) / 1000));
      }, 1000);

      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }

    if (timerRef.current) clearInterval(timerRef.current);
    if (status === 'idle') setElapsed(0);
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

        if (stopFn) {
          attachStopFn(stopFn);
        } else {
          reset();
          toast.error(t('errors.default'));
        }
      } catch {
        reset();
        toast.error(t('errors.default'));
      }
    } else if (currentStatus === 'recording') {
      stopRecording();
    }
  }, [attachStopFn, beginRecording, reset, stopRecording, t]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (status === 'submitting') {
        return;
      }
      if (!event.ctrlKey || event.code !== 'KeyB') {
        return;
      }
      if (event.repeat) {
        return;
      }
      if (event.isComposing) {
        return;
      }
      if (isEventTargetInEditableField(event.target)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      toggleRecording();
    };

    window.addEventListener('keydown', onKeyDown, true);

    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [status, toggleRecording]);

  const submitRecording = useCallback(
    (title: string, description: string) => {
      if (submitInFlightRef.current) {
        return;
      }
      const organizationId = session.data?.session?.activeOrganizationId;
      if (!organizationId) {
        toast.error(t('errors.default'));

        return;
      }

      submitInFlightRef.current = true;
      setIsSubmitting(true);

      const state = useSessionRecordingStore.getState();
      const events = state.getEventsSnapshot();
      const durationMs = Math.max(0, Date.now() - (startedAt ?? Date.now()));
      const recordedAt = new Date(startedAt ?? Date.now()).toISOString();
      const replayPayload = {
        title,
        description,
        recordedAt,
        duration: durationMs,
        userAgent: navigator.userAgent,
        url: window.location.href,
        events
      };

      const replayFile = new File(
        [JSON.stringify(replayPayload)],
        'session-recording.json',
        { type: BUG_REPORT_REPLAY_CONTENT_TYPE }
      );

      void (async () => {
        try {
          const client = requireConvexClient();
          const upload = await client.mutation(
            convexApi.bugReports.generateUploadUrl,
            castConvexArgs<
              FunctionArgs<typeof convexApi.bugReports.generateUploadUrl>
            >({
              clinicId: organizationId,
              contentType: BUG_REPORT_REPLAY_CONTENT_TYPE
            })
          );
          const storageId = await uploadFileToConvexStorage(
            upload.uploadUrl,
            replayFile,
            BUG_REPORT_REPLAY_CONTENT_TYPE
          );
          const data = await client.mutation(
            convexApi.bugReports.create,
            castConvexArgs<FunctionArgs<typeof convexApi.bugReports.create>>({
              clinicId: organizationId,
              title,
              description: description.length > 0 ? description : null,
              currentUrl: window.location.href,
              userAgent: navigator.userAgent,
              recordedAt,
              durationMs,
              eventCount: events.length,
              storageId,
              replayContentType: BUG_REPORT_REPLAY_CONTENT_TYPE,
              replaySizeBytes: replayFile.size
            })
          );

          const replayPageUrl = `${window.location.origin}/session-replay/${data.id}`;
          reset();
          toast.defaultLayer.success(t('sessionRecording.toast.submitted'), {
            duration: 8000,
            action: {
              label: t('sessionRecording.toast.openReplay'),
              onClick: () => {
                window.open(replayPageUrl, '_blank', 'noopener,noreferrer');
              }
            }
          });
        } catch (error) {
          handleConvexError(error, { forceToast: true });
        } finally {
          submitInFlightRef.current = false;
          setIsSubmitting(false);
        }
      })();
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
    reset
  };
}
