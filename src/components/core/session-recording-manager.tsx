import { SessionRecordingDialog } from '@/components/dialogts/core/session-recording-dialog';
import { SessionRecordingOverlay } from '@/components/core/session-recording-overlay';
import { useSessionRecording } from '@/hooks/core/session-recording';

export function SessionRecordingManager() {
  const sessionRecording = useSessionRecording();

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <>
      <SessionRecordingOverlay
        isRecording={sessionRecording.status === 'recording'}
        elapsed={sessionRecording.elapsed}
        onStop={sessionRecording.stopRecording}
      />
      <SessionRecordingDialog
        open={sessionRecording.status === 'submitting'}
        duration={formatDuration(sessionRecording.elapsed)}
        onOpenChange={(open) => {
          if (!open) sessionRecording.reset();
        }}
        onSubmit={sessionRecording.downloadRecording}
      />
    </>
  );
}
