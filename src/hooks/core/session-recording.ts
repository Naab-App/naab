import { useCallback, useEffect, useRef, useState } from 'react';
import { record } from 'rrweb';
import { bugReports } from '@/api/bug-reports';
import { uploads } from '@/api/uploads';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SESSION_RECORDING_RRWEB_BLOCK_CLASS } from '@/constants/core/session-recording-rrweb-block';
import { useSessionRecordingStore } from '@/stores/session-recording';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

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

export function useSessionRecording() {
  const { t } = useTranslation();
  const status = useSessionRecordingStore((s) => s.status);
  const events = useSessionRecordingStore((s) => s.events);
  const startedAt = useSessionRecordingStore((s) => s.startedAt);
  const beginRecording = useSessionRecordingStore((s) => s.beginRecording);
  const attachStopFn = useSessionRecordingStore((s) => s.attachStopFn);
  const stopRecording = useSessionRecordingStore((s) => s.stopRecording);
  const reset = useSessionRecordingStore((s) => s.reset);
  const [elapsed, setElapsed] = useState(0);
  const submitInFlightRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const createBugReportReplayUploadUrl =
    bugReports.hooks.useCreateBugReportReplayUploadUrl();
  const createBugReport = bugReports.hooks.useCreateBugReport();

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
      submitInFlightRef.current = true;

      const state = useSessionRecordingStore.getState();
      const durationMs = Math.max(0, Date.now() - (startedAt ?? Date.now()));
      const recordedAt = new Date(startedAt ?? Date.now()).toISOString();
      const replayPayload = {
        title,
        description,
        recordedAt,
        duration: durationMs,
        userAgent: navigator.userAgent,
        url: window.location.href,
        events: state.events
      };

      const replayFile = new File(
        [JSON.stringify(replayPayload)],
        'session-recording.json',
        { type: BUG_REPORT_REPLAY_CONTENT_TYPE }
      );

      reset();

      void (async () => {
        const toastId = toast.loading(t('sessionRecording.toast.submitting'), {
          duration: Number.POSITIVE_INFINITY
        });

        try {
          const replayUpload = await createBugReportReplayUploadUrl.mutateAsync(
            {
              contentType: BUG_REPORT_REPLAY_CONTENT_TYPE
            }
          );

          await uploads.functions.uploadToPresignedUrl(
            replayUpload.uploadUrl,
            replayFile,
            '/api/v1/bug-reports/replay-upload-url'
          );

          createBugReport.mutate(
            {
              title,
              description: description || null,
              currentUrl: window.location.href,
              userAgent: navigator.userAgent,
              recordedAt,
              durationMs,
              eventCount: state.events.length,
              replayKey: replayUpload.key,
              replayContentType: BUG_REPORT_REPLAY_CONTENT_TYPE,
              replaySizeBytes: replayFile.size
            },
            {
              onSuccess: (data) => {
                const replayPageUrl = `${window.location.origin}/session-replay/${data.id}`;
                toast.success(t('sessionRecording.toast.submitted'), {
                  id: toastId,
                  duration: 8000,
                  action: {
                    label: t('sessionRecording.toast.openReplay'),
                    onClick: () => {
                      window.open(
                        replayPageUrl,
                        '_blank',
                        'noopener,noreferrer'
                      );
                    }
                  }
                });
              },
              onError: (error) => {
                toast.error(getApiErrorMessage(error), {
                  id: toastId,
                  duration: 4000
                });
              },
              onSettled: () => {
                submitInFlightRef.current = false;
              }
            }
          );
        } catch (error) {
          submitInFlightRef.current = false;
          toast.error(getApiErrorMessage(error), {
            id: toastId,
            duration: 4000
          });
        }
      })();
    },
    [createBugReport, createBugReportReplayUploadUrl, reset, startedAt, t]
  );

  return {
    status,
    events,
    elapsed,
    startedAt,
    toggleRecording,
    stopRecording,
    submitRecording,
    reset
  };
}
