import { SessionRecordingOverlay } from '@/components/core/session-recording-overlay';
import { SessionRecordingDialog } from '@/components/dialogts/core/session-recording-dialog';
import { useSessionRecording } from '@/hooks/core/session-recording';
import { useTranslation } from 'react-i18next';

export function SessionRecordingManager() {
  const { t } = useTranslation();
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
        dialogTitle={
          sessionRecording.pendingReplay
            ? t('sessionRecording.dialog.titleWithReplay')
            : t('sessionRecording.dialog.titleNoReplay')
        }
        onOpenChange={(open) => {
          if (!open) sessionRecording.reset();
        }}
        onSubmit={sessionRecording.submitRecording}
      />
    </>
  );
}
