import { useCallback, useEffect, useRef, useState } from 'react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { bugReports } from '@/api/bug-reports';
import { uploads } from '@/api/uploads';
import { useSessionRecordingStore } from '@/stores/session-recording';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

const BUG_REPORT_REPLAY_CONTENT_TYPE = 'application/json' as const;

export function useSessionRecording() {
  const { t } = useTranslation();
  const status = useSessionRecordingStore((s) => s.status);
  const events = useSessionRecordingStore((s) => s.events);
  const startedAt = useSessionRecordingStore((s) => s.startedAt);
  const startRecording = useSessionRecordingStore((s) => s.startRecording);
  const stopRecording = useSessionRecordingStore((s) => s.stopRecording);
  const reset = useSessionRecordingStore((s) => s.reset);
  const [elapsed, setElapsed] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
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

  const toggleRecording = useCallback(async () => {
    const currentStatus = useSessionRecordingStore.getState().status;

    if (currentStatus === 'idle') {
      try {
        const { record } = await import('rrweb');
        const stopFn = record({
          emit: (event) => {
            useSessionRecordingStore.getState().addEvent(event);
          }
        });

        if (stopFn) {
          startRecording(stopFn);
          toast.success(t('sessionRecording.toast.started'));
        } else {
          toast.error(t('errors.default'));
        }
      } catch {
        toast.error(t('errors.default'));
      }
    } else if (currentStatus === 'recording') {
      stopRecording();
    }
  }, [startRecording, stopRecording, t]);

  useHotkey(
    { key: 'B', ctrl: true },
    () => {
      toggleRecording();
    },
    {
      preventDefault: true,
      ignoreInputs: true,
      enabled: status !== 'submitting'
    }
  );

  const submitRecording = useCallback(
    async (title: string, description: string) => {
      if (isSubmitting) {
        return;
      }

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

      try {
        setIsSubmitting(true);

        const replayUpload =
          await createBugReportReplayUploadUrl.mutateAsync({
            contentType: BUG_REPORT_REPLAY_CONTENT_TYPE
          });

        await uploads.functions.uploadToPresignedUrl(
          replayUpload.uploadUrl,
          replayFile,
          '/api/v1/bug-reports/replay-upload-url'
        );

        await createBugReport.mutateAsync({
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
        });

        toast.success(t('sessionRecording.toast.submitted'));
        reset();
      } catch (error) {
        toast.error(getApiErrorMessage(error));
        throw error;
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      createBugReport,
      createBugReportReplayUploadUrl,
      elapsed,
      isSubmitting,
      reset,
      startedAt,
      t
    ]
  );

  return {
    status,
    events,
    elapsed,
    startedAt,
    isSubmitting,
    toggleRecording,
    stopRecording,
    submitRecording,
    reset
  };
}
