import { createPortal } from 'react-dom';
import { CloudArrowUpIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { GlobalDropOverlayHook } from '@/hooks/pages/_app/patient-detail/global-drop-overlay';

interface GlobalDropOverlayProps {
  globalDropOverlay: GlobalDropOverlayHook;
}

const SPRING_ENTER = {
  type: 'spring' as const,
  stiffness: 200,
  damping: 18,
  mass: 0.8
};

const AURORA_ORBS = [
  {
    style: {
      top: '-15%',
      left: '-10%',
      width: '50vmax',
      height: '50vmax',
      background:
        'radial-gradient(circle at 40% 40%, color-mix(in srgb, var(--primary) 40%, transparent) 0%, color-mix(in srgb, var(--primary) 15%, transparent) 40%, transparent 70%)',
      filter: 'blur(40px)'
    },
    animate: { x: [0, 80, -40, 60, 0], y: [0, 60, -30, 40, 0] },
    duration: 14
  },
  {
    style: {
      bottom: '-20%',
      right: '-15%',
      width: '55vmax',
      height: '55vmax',
      background:
        'radial-gradient(circle at 60% 60%, color-mix(in srgb, var(--purple, #9333ea) 35%, transparent) 0%, color-mix(in srgb, var(--primary) 12%, transparent) 45%, transparent 70%)',
      filter: 'blur(50px)'
    },
    animate: { x: [0, -70, 50, -30, 0], y: [0, -50, 30, -60, 0] },
    duration: 16
  },
  {
    style: {
      top: '10%',
      right: '5%',
      width: '35vmax',
      height: '35vmax',
      background:
        'radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--primary) 30%, transparent) 0%, color-mix(in srgb, var(--success) 10%, transparent) 50%, transparent 70%)',
      filter: 'blur(35px)'
    },
    animate: { x: [0, -60, 40, -20, 0], y: [0, 40, -50, 20, 0] },
    duration: 12
  },
  {
    style: {
      bottom: '5%',
      left: '10%',
      width: '40vmax',
      height: '40vmax',
      background:
        'radial-gradient(circle at 30% 70%, color-mix(in srgb, var(--purple, #9333ea) 25%, transparent) 0%, color-mix(in srgb, var(--primary) 8%, transparent) 50%, transparent 70%)',
      filter: 'blur(45px)'
    },
    animate: { x: [0, 50, -30, 40, 0], y: [0, -40, 60, -20, 0] },
    duration: 18
  },
  {
    style: {
      top: '40%',
      left: '30%',
      width: '30vmax',
      height: '30vmax',
      background:
        'radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--primary) 20%, transparent) 0%, color-mix(in srgb, var(--purple, #9333ea) 8%, transparent) 50%, transparent 70%)',
      filter: 'blur(60px)'
    },
    animate: { x: [0, 30, -50, 20, 0], y: [0, -30, 20, -40, 0] },
    duration: 20
  }
] as const;

export function GlobalDropOverlay(props: GlobalDropOverlayProps) {
  const { t } = useTranslation();
  const { isDragging, isStorageFull } = props.globalDropOverlay;

  return createPortal(
    <AnimatePresence>
      {isDragging && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-9999 flex flex-col items-center justify-center overflow-hidden"
        >
          <motion.div
            className="absolute inset-0 bg-background-base/60 backdrop-blur-sm dark:bg-background-base/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          />
          {isStorageFull ? (
            <StorageFullContent />
          ) : (
            <>
              {AURORA_ORBS.map((orb, i) => (
                <motion.div
                  key={i}
                  className="pointer-events-none absolute rounded-full"
                  style={orb.style}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    ...orb.animate
                  }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={{
                    opacity: { delay: i * 0.05, duration: 0.6 },
                    scale: { delay: i * 0.05, duration: 0.6 },
                    x: {
                      duration: orb.duration,
                      repeat: Infinity,
                      repeatType: 'mirror',
                      ease: 'easeInOut'
                    },
                    y: {
                      duration: orb.duration,
                      repeat: Infinity,
                      repeatType: 'mirror',
                      ease: 'easeInOut'
                    }
                  }}
                />
              ))}
              <motion.div
                className="pointer-events-none absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                style={{
                  background:
                    'radial-gradient(ellipse 80% 60% at 50% 50%, color-mix(in srgb, var(--primary) 6%, transparent), transparent)'
                }}
              />
            </>
          )}
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ delay: 0.08, ...SPRING_ENTER }}
            className="relative z-10"
          >
            {isStorageFull ? (
              <div className="relative flex items-center justify-center size-22 rounded-full bg-destructive/10 border border-destructive/20">
                <WarningCircleIcon
                  weight="duotone"
                  className="size-12 text-destructive"
                />
              </div>
            ) : (
              <div className="relative">
                <motion.div
                  className="absolute -inset-4 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, color-mix(in srgb, var(--primary) 20%, transparent), transparent 70%)'
                  }}
                  animate={{
                    scale: [1, 1.5, 1],
                    opacity: [0.7, 0.25, 0.7]
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: 'easeInOut'
                  }}
                />
                <div className="relative flex items-center justify-center size-22 rounded-full bg-primary/10 border border-primary/20 backdrop-blur-xs">
                  <motion.div
                    animate={{ y: [0, -3, 0] }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'easeInOut'
                    }}
                  >
                    <CloudArrowUpIcon
                      weight="duotone"
                      className="size-11 text-primary"
                    />
                  </motion.div>
                </div>
              </div>
            )}
          </motion.div>
          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 8, opacity: 0 }}
            transition={{
              delay: 0.15,
              duration: 0.4,
              ease: [0.22, 1, 0.36, 1]
            }}
            className="relative z-10 mt-6 text-center"
          >
            {isStorageFull ? (
              <>
                <h3 className="text-lg font-semibold text-destructive">
                  {t('patientDetail.attachments.storageFullTitle')}
                </h3>
                <p className="mt-1.5 text-sm text-text-secondary">
                  {t('patientDetail.attachments.storageFullDescription')}
                </p>
              </>
            ) : (
              <>
                <h3 className="text-lg font-semibold text-text-primary">
                  {t('patientDetail.attachments.dropToUpload')}
                </h3>
                <p className="mt-1.5 text-sm text-text-secondary">
                  {t('patientDetail.attachments.releaseToUpload')}
                </p>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function StorageFullContent() {
  return (
    <motion.div
      className="pointer-events-none absolute inset-0"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        background:
          'radial-gradient(ellipse at center, color-mix(in srgb, var(--error) 8%, transparent), transparent 70%)'
      }}
    />
  );
}
