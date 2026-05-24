import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { GlobalDropOverlayCenterIcon } from '@/components/pages/_app/patient-detail/tab-patient-information/global-drop-overlay-center-icon';
import type { GlobalDropOverlayHook } from '@/hooks/pages/_app/patient-detail/global-drop-overlay';
import { useGlobalDropOverlayVisual } from '@/hooks/pages/_app/patient-detail/global-drop-overlay-visual';

interface GlobalDropOverlayProps {
  globalDropOverlay: GlobalDropOverlayHook;
}

const SPRING_ENTER = {
  type: 'spring' as const,
  stiffness: 200,
  damping: 18,
  mass: 0.8
};

export function GlobalDropOverlay(props: GlobalDropOverlayProps) {
  const { t } = useTranslation();
  const { isDragging, isStorageFull } = props.globalDropOverlay;
  const visual = useGlobalDropOverlayVisual(props.globalDropOverlay);

  return createPortal(
    <AnimatePresence>
      {isDragging && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-9999 pointer-events-none flex flex-col items-center justify-center overflow-hidden"
        >
          <motion.div
            className="absolute inset-0 bg-background-base/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          />
          {isStorageFull ? (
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
          ) : (
            <>
              {orbLayers.map((layer, index) => {
                if (!layer.frame) {
                  return null;
                }

                return (
                  <motion.div
                    key={getGlobalDropOverlayOrbKey(layer.orb)}
                    className="pointer-events-none absolute"
                    style={{ left: layer.frame.left, top: layer.frame.top }}
                    initial={{ x: 0, y: 0 }}
                    animate={{ x: layer.frame.pullX, y: layer.frame.pullY }}
                    transition={{
                      x: {
                        type: 'spring',
                        stiffness: 12 + layer.orb.depth * 14,
                        damping: 22,
                        mass: 2.5
                      },
                      y: {
                        type: 'spring',
                        stiffness: 12 + layer.orb.depth * 14,
                        damping: 22,
                        mass: 2.5
                      }
                    }}
                  >
                    <motion.div
                      className="rounded-full will-change-transform"
                      style={{
                        width: layer.orb.size,
                        height: layer.orb.size,
                        background: layer.frame.background,
                        filter: `blur(${layer.orb.blur}px)`
                      }}
                      initial={{ opacity: 0, scale: 0.5, rotate: 0 }}
                      animate={{
                        opacity: 1,
                        scale: layer.orb.scalePulse,
                        rotate: layer.orb.rotate,
                        ...layer.orb.drift
                      }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={{
                        opacity: { delay: index * 0.04, duration: 0.5 },
                        scale: {
                          delay: index * 0.04,
                          duration: layer.orb.scaleDuration,
                          repeat: Infinity,
                          repeatType: 'mirror',
                          ease: 'easeInOut'
                        },
                        rotate: {
                          duration: layer.orb.rotateDuration,
                          repeat: Infinity,
                          repeatType: 'mirror',
                          ease: 'easeInOut'
                        },
                        x: {
                          duration: layer.orb.driftDuration,
                          repeat: Infinity,
                          repeatType: 'mirror',
                          ease: 'easeInOut'
                        },
                        y: {
                          duration: layer.orb.driftDuration,
                          repeat: Infinity,
                          repeatType: 'mirror',
                          ease: 'easeInOut'
                        }
                      }}
                    />
                  </motion.div>
              ))}
              <motion.div
                className="pointer-events-none absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.55 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.1, duration: 0.4 }}
                style={{ background: visual.spotlightBg }}
              />
              <motion.div
                className="pointer-events-none absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.35 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.15, duration: 0.5 }}
                style={{ background: visual.trailBg }}
              />
              <motion.div
                className="pointer-events-none absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                style={{ background: visual.ambientBg }}
              />
            </>
          )}
          <motion.div
            initial={{ scale: 0.6, opacity: 0, x: 0, y: 0 }}
            animate={{
              scale: 1,
              opacity: 1,
              x: visual.contentDx,
              y: visual.contentDy
            }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{
              ...SPRING_ENTER,
              delay: 0.08,
              x: { type: 'spring', stiffness: 24, damping: 28 },
              y: { type: 'spring', stiffness: 24, damping: 28 }
            }}
            className="relative z-10"
          >
            <GlobalDropOverlayCenterIcon variant={visual.centerIconVariant} />
          </motion.div>
          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{
              y: 0,
              opacity: 1,
              x: visual.contentDx * 0.5,
              translateY: visual.contentDy * 0.5
            }}
            exit={{ y: 8, opacity: 0 }}
            transition={{
              delay: 0.15,
              duration: 0.4,
              ease: [0.22, 1, 0.36, 1],
              x: { type: 'spring', stiffness: 18, damping: 28 },
              translateY: { type: 'spring', stiffness: 18, damping: 28 }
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
            ) : visual.isInvalidFileDrag ? (
              <>
                <h3 className="text-lg font-semibold text-destructive">
                  {t('patientDetail.attachments.invalidDropTitle')}
                </h3>
                <p className="mt-1.5 text-sm text-text-secondary">
                  {t('patientDetail.attachments.invalidDropDescription')}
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
