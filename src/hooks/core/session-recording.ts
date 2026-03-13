import { useCallback, useEffect, useRef, useState } from 'react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { record } from 'rrweb';
import { useSessionRecordingStore } from '@/stores/session-recording';

export function useSessionRecording() {
  const status = useSessionRecordingStore((s) => s.status);
  const events = useSessionRecordingStore((s) => s.events);
  const startedAt = useSessionRecordingStore((s) => s.startedAt);
  const startRecording = useSessionRecordingStore((s) => s.startRecording);
  const stopRecording = useSessionRecordingStore((s) => s.stopRecording);
  const reset = useSessionRecordingStore((s) => s.reset);
  const [elapsed, setElapsed] = useState(0);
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
      const stopFn = record({
        emit: (event) => {
          useSessionRecordingStore.getState().addEvent(event);
        }
      });

      if (stopFn) {
        startRecording(stopFn);
      }
    } else if (currentStatus === 'recording') {
      stopRecording();
    }
  }, [startRecording, stopRecording]);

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

  const downloadRecording = useCallback(
    (title: string, description: string) => {
      const state = useSessionRecordingStore.getState();
      const duration = elapsed * 1000;

      const payload = {
        title,
        description,
        recordedAt: new Date().toISOString(),
        duration,
        userAgent: navigator.userAgent,
        url: window.location.href,
        events: state.events
      };

      const blob = new Blob([JSON.stringify(payload)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `session-recording-${slug}-${timestamp}.json`;

      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      reset();
    },
    [elapsed, reset]
  );

  return {
    status,
    events,
    elapsed,
    startedAt,
    toggleRecording,
    stopRecording,
    downloadRecording,
    reset
  };
}
