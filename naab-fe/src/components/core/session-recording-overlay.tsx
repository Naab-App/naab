import { StopIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { SESSION_RECORDING_RRWEB_BLOCK_CLASS } from '@/constants/core/session-recording-rrweb-block';
import { cn } from '@/utils/common/cn';

const FADE = { duration: 0.3 } as const;

interface SessionRecordingOverlayProps {
  isRecording: boolean;
  elapsed: number;
  onStop: () => void;
}

export function SessionRecordingOverlay(props: SessionRecordingOverlayProps) {
  const { t } = useTranslation();

  return (
    <AnimatePresence>
      {props.isRecording && (
        <motion.div
          key="session-recording-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FADE}
          className={cn(
            SESSION_RECORDING_RRWEB_BLOCK_CLASS,
            'pointer-events-none fixed inset-0 z-[9998] rounded-sm ring-[3px] ring-inset ring-red-500/50 shadow-[inset_0_0_20px_0_rgba(239,68,68,0.1)]'
          )}
        >
          <div
            className={cn(
              SESSION_RECORDING_RRWEB_BLOCK_CLASS,
              'pointer-events-auto fixed bottom-5 inset-x-0 mx-auto flex w-fit items-center gap-3 rounded-xl border border-border-default bg-background-base py-2 ps-4 pe-2 shadow-lg'
            )}
          >
            <span className="relative flex size-3">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex size-3 rounded-full bg-red-500" />
            </span>
            <span className="text-sm font-semibold tracking-wide text-text-primary select-none">
              {t('sessionRecording.recording')}
            </span>
            <span className="font-mono text-sm text-text-secondary tabular-nums select-none">
              {`${String(Math.floor(props.elapsed / 60)).padStart(2, '0')}:${String(props.elapsed % 60).padStart(2, '0')}`}
            </span>
            <div className="h-5 w-px bg-border-default" />
            <Button
              variant="destructive"
              size="sm"
              className="h-7 gap-x-2 px-2 text-xs font-medium"
              onClick={props.onStop}
            >
              <StopIcon size={14} weight="fill" />
              {t('sessionRecording.stop')}
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
