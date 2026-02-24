import { useMemo } from 'react';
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

interface OrbConfig {
  anchor: { cx: number; cy: number };
  gradientCenter: { gx: number; gy: number };
  depth: number;
  size: string;
  colors: [string, string];
  blur: number;
  animate: { x: number[]; y: number[] };
  duration: number;
}

const AURORA_ORBS: OrbConfig[] = [
  {
    anchor: { cx: 0.15, cy: 0.15 },
    gradientCenter: { gx: 40, gy: 40 },
    depth: 0.9,
    size: '50vmax',
    colors: ['var(--primary) 40%', 'var(--primary) 15%'],
    blur: 40,
    animate: { x: [0, 80, -40, 60, 0], y: [0, 60, -30, 40, 0] },
    duration: 14
  },
  {
    anchor: { cx: 0.85, cy: 0.85 },
    gradientCenter: { gx: 60, gy: 60 },
    depth: 1.0,
    size: '55vmax',
    colors: ['var(--purple, #9333ea) 35%', 'var(--primary) 12%'],
    blur: 50,
    animate: { x: [0, -70, 50, -30, 0], y: [0, -50, 30, -60, 0] },
    duration: 16
  },
  {
    anchor: { cx: 0.8, cy: 0.2 },
    gradientCenter: { gx: 50, gy: 30 },
    depth: 0.6,
    size: '35vmax',
    colors: ['var(--primary) 30%', 'var(--success) 10%'],
    blur: 35,
    animate: { x: [0, -60, 40, -20, 0], y: [0, 40, -50, 20, 0] },
    duration: 12
  },
  {
    anchor: { cx: 0.2, cy: 0.8 },
    gradientCenter: { gx: 30, gy: 70 },
    depth: 0.75,
    size: '40vmax',
    colors: ['var(--purple, #9333ea) 25%', 'var(--primary) 8%'],
    blur: 45,
    animate: { x: [0, 50, -30, 40, 0], y: [0, -40, 60, -20, 0] },
    duration: 18
  },
  {
    anchor: { cx: 0.5, cy: 0.5 },
    gradientCenter: { gx: 50, gy: 50 },
    depth: 0.5,
    size: '30vmax',
    colors: ['var(--primary) 20%', 'var(--purple, #9333ea) 8%'],
    blur: 60,
    animate: { x: [0, 30, -50, 20, 0], y: [0, -30, 20, -40, 0] },
    duration: 20
  }
];

const MOUSE_PULL = 120;
const GRADIENT_SHIFT = 25;

function buildOrbGradient(
  orb: OrbConfig,
  mx: number,
  my: number
): string {
  const dx = mx - orb.anchor.cx;
  const dy = my - orb.anchor.cy;
  const gx = orb.gradientCenter.gx + dx * GRADIENT_SHIFT;
  const gy = orb.gradientCenter.gy + dy * GRADIENT_SHIFT;
  return `radial-gradient(circle at ${gx}% ${gy}%, color-mix(in srgb, ${orb.colors[0]}, transparent) 0%, color-mix(in srgb, ${orb.colors[1]}, transparent) 45%, transparent 70%)`;
}

export function GlobalDropOverlay(props: GlobalDropOverlayProps) {
  const { t } = useTranslation();
  const { isDragging, isStorageFull, mousePos } = props.globalDropOverlay;

  const mx = mousePos.x;
  const my = mousePos.y;

  const orbData = useMemo(
    () =>
      AURORA_ORBS.map((orb) => {
        const dx = mx - orb.anchor.cx;
        const dy = my - orb.anchor.cy;
        const pull = MOUSE_PULL * orb.depth;
        return {
          pullX: dx * pull,
          pullY: dy * pull,
          left: `calc(${orb.anchor.cx * 100}% - ${orb.size} / 2)`,
          top: `calc(${orb.anchor.cy * 100}% - ${orb.size} / 2)`,
          background: buildOrbGradient(orb, mx, my)
        };
      }),
    [mx, my]
  );

  const spotlightBg = useMemo(
    () =>
      `radial-gradient(ellipse 50% 40% at ${mx * 100}% ${my * 100}%, color-mix(in srgb, var(--primary) 10%, transparent), transparent)`,
    [mx, my]
  );

  const ambientBg = useMemo(() => {
    const cx = 40 + (mx - 0.5) * 20;
    const cy = 40 + (my - 0.5) * 20;
    return `radial-gradient(ellipse 90% 70% at ${cx}% ${cy}%, color-mix(in srgb, var(--primary) 5%, transparent), transparent)`;
  }, [mx, my]);

  const contentDx = (mx - 0.5) * -14;
  const contentDy = (my - 0.5) * -14;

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
              {AURORA_ORBS.map((orb, i) => {
                const data = orbData[i]!;
                return (
                  <motion.div
                    key={i}
                    className="pointer-events-none absolute"
                    style={{ left: data.left, top: data.top }}
                    initial={{ x: 0, y: 0 }}
                    animate={{ x: data.pullX, y: data.pullY }}
                    transition={{
                      x: {
                        type: 'spring',
                        stiffness: 35 + orb.depth * 35,
                        damping: 16,
                        mass: 1.4
                      },
                      y: {
                        type: 'spring',
                        stiffness: 35 + orb.depth * 35,
                        damping: 16,
                        mass: 1.4
                      }
                    }}
                  >
                    <motion.div
                      className="rounded-full will-change-transform"
                      style={{
                        width: orb.size,
                        height: orb.size,
                        background: data.background,
                        filter: `blur(${orb.blur}px)`
                      }}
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
                  </motion.div>
                );
              })}

              <motion.div
                className="pointer-events-none absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.55 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.1, duration: 0.4 }}
                style={{ background: spotlightBg }}
              />

              <motion.div
                className="pointer-events-none absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.45 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.15, duration: 0.5 }}
                style={{ background: ambientBg }}
              />
            </>
          )}

          <motion.div
            initial={{ scale: 0.6, opacity: 0, x: 0, y: 0 }}
            animate={{
              scale: 1,
              opacity: 1,
              x: contentDx,
              y: contentDy
            }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{
              ...SPRING_ENTER,
              delay: 0.08,
              x: { type: 'spring', stiffness: 80, damping: 22 },
              y: { type: 'spring', stiffness: 80, damping: 22 }
            }}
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
            animate={{
              y: 0,
              opacity: 1,
              x: contentDx * 0.5,
              translateY: contentDy * 0.5
            }}
            exit={{ y: 8, opacity: 0 }}
            transition={{
              delay: 0.15,
              duration: 0.4,
              ease: [0.22, 1, 0.36, 1],
              x: { type: 'spring', stiffness: 60, damping: 24 },
              translateY: { type: 'spring', stiffness: 60, damping: 24 }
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
