import { StopIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { SESSION_RECORDING_RRWEB_BLOCK_CLASS } from '@/constants/core/session-recording-rrweb-block';
import { cn } from '@/utils/common/cn';

interface SessionRecordingOverlayProps {
  isRecording: boolean;
  elapsed: number;
  onStop: () => void;
}

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SessionRecordingOverlay(props: SessionRecordingOverlayProps) {
  const { t } = useTranslation();

  return (
    <AnimatePresence>
      {props.isRecording && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className={cn(
              SESSION_RECORDING_RRWEB_BLOCK_CLASS,
              'fixed inset-0 z-[9998] pointer-events-none rounded-sm'
            )}
            style={{
              boxShadow:
                'inset 0 0 0 3px rgba(239, 68, 68, 0.5), inset 0 0 20px 0 rgba(239, 68, 68, 0.1)'
            }}
          />
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={cn(
              SESSION_RECORDING_RRWEB_BLOCK_CLASS,
              'fixed bottom-5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-[9999] flex items-center gap-3 rounded-xl border border-border-default bg-background-base ps-4 pe-2 py-2 shadow-lg'
            )}
          >
            <span className="relative flex size-3">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex size-3 rounded-full bg-red-500" />
            </span>
            <span className="text-sm font-semibold text-text-primary tracking-wide select-none">
              {t('sessionRecording.recording')}
            </span>
            <span className="text-sm font-mono text-text-secondary tabular-nums select-none">
              {formatElapsed(props.elapsed)}
            </span>
            <div className="w-px h-5 bg-border-default" />
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-7 px-2 text-xs font-medium gap-x-2"
              onClick={props.onStop}
            >
              <StopIcon size={14} weight="fill" />
              {t('sessionRecording.stop')}
            </Button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
