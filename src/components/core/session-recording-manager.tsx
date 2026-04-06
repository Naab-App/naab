import { SessionRecordingOverlay } from '@/components/core/session-recording-overlay';
import { SessionRecordingDialog } from '@/components/dialogts/core/session-recording-dialog';
import { useSessionRecording } from '@/hooks/core/session-recording';

export function SessionRecordingManager() {
  const sessionRecording = useSessionRecording();

  return (
    <>
      <SessionRecordingOverlay
        isRecording={sessionRecording.status === 'recording'}
        elapsed={sessionRecording.elapsed}
        onStop={sessionRecording.stopRecording}
      />
      <SessionRecordingDialog
        open={sessionRecording.status === 'submitting'}
        isLoading={sessionRecording.isSubmitting}
        onOpenChange={(open) => {
          if (!open && !sessionRecording.isSubmitting) sessionRecording.reset();
        }}
        onSubmit={sessionRecording.submitRecording}
      />
    </>
  );
}
