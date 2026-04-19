import { useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  CloudArrowUpIcon,
  ProhibitIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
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
  drift: { x: number[]; y: number[] };
  driftDuration: number;
  rotate: number[];
  rotateDuration: number;
  scalePulse: number[];
  scaleDuration: number;
}

function createAuroraOrbs(palette: {
  P: string;
  PL: string;
  PD: string;
}): OrbConfig[] {
  const { P, PL, PD } = palette;

  return [
    // --- LARGE ATMOSPHERIC WASH (background layer) ---
    {
      anchor: { cx: 0.3, cy: 0.25 },
      gradientCenter: { gx: 45, gy: 40 },
      depth: 0.3,
      size: '85vmax',
      colors: [`${P} 18%`, `${PD} 5%`],
      blur: 90,
      drift: { x: [0, 40, -25, 30, 0], y: [0, 30, -20, 25, 0] },
      driftDuration: 28,
      rotate: [0, 3, -2, 4, 0],
      rotateDuration: 36,
      scalePulse: [1, 1.04, 0.97, 1.02, 1],
      scaleDuration: 30
    },
    {
      anchor: { cx: 0.7, cy: 0.75 },
      gradientCenter: { gx: 55, gy: 60 },
      depth: 0.35,
      size: '75vmax',
      colors: [`${PD} 15%`, `${P} 6%`],
      blur: 80,
      drift: { x: [0, -35, 20, -28, 0], y: [0, -25, 35, -15, 0] },
      driftDuration: 25,
      rotate: [0, -4, 2, -3, 0],
      rotateDuration: 32,
      scalePulse: [1, 1.03, 0.96, 1.05, 1],
      scaleDuration: 26
    },

    // --- MEDIUM ORBS (mid-ground layer) ---
    {
      anchor: { cx: 0.12, cy: 0.12 },
      gradientCenter: { gx: 40, gy: 40 },
      depth: 0.9,
      size: '48vmax',
      colors: [`${P} 38%`, `${PD} 14%`],
      blur: 40,
      drift: { x: [0, 80, -40, 60, 0], y: [0, 60, -30, 40, 0] },
      driftDuration: 14,
      rotate: [0, 8, -4, 6, 0],
      rotateDuration: 22,
      scalePulse: [1, 1.06, 0.97, 1.03, 1],
      scaleDuration: 18
    },
    {
      anchor: { cx: 0.88, cy: 0.85 },
      gradientCenter: { gx: 60, gy: 60 },
      depth: 1.0,
      size: '52vmax',
      colors: [`${PD} 32%`, `${P} 12%`],
      blur: 48,
      drift: { x: [0, -70, 50, -30, 0], y: [0, -50, 30, -60, 0] },
      driftDuration: 16,
      rotate: [0, -6, 3, -8, 0],
      rotateDuration: 26,
      scalePulse: [1, 1.04, 0.95, 1.07, 1],
      scaleDuration: 20
    },
    {
      anchor: { cx: 0.78, cy: 0.18 },
      gradientCenter: { gx: 50, gy: 30 },
      depth: 0.6,
      size: '34vmax',
      colors: [`${PL} 28%`, `${P} 10%`],
      blur: 35,
      drift: { x: [0, -60, 40, -20, 0], y: [0, 40, -50, 20, 0] },
      driftDuration: 12,
      rotate: [0, 12, -6, 10, 0],
      rotateDuration: 18,
      scalePulse: [1, 1.08, 0.94, 1.05, 1],
      scaleDuration: 14
    },
    {
      anchor: { cx: 0.22, cy: 0.78 },
      gradientCenter: { gx: 30, gy: 70 },
      depth: 0.75,
      size: '38vmax',
      colors: [`${P} 24%`, `${PL} 8%`],
      blur: 44,
      drift: { x: [0, 50, -30, 40, 0], y: [0, -40, 60, -20, 0] },
      driftDuration: 18,
      rotate: [0, -10, 5, -7, 0],
      rotateDuration: 24,
      scalePulse: [1, 1.05, 0.96, 1.04, 1],
      scaleDuration: 16
    },
    {
      anchor: { cx: 0.5, cy: 0.48 },
      gradientCenter: { gx: 50, gy: 50 },
      depth: 0.5,
      size: '28vmax',
      colors: [`${PL} 20%`, `${PD} 8%`],
      blur: 55,
      drift: { x: [0, 30, -50, 20, 0], y: [0, -30, 20, -40, 0] },
      driftDuration: 20,
      rotate: [0, 5, -3, 7, 0],
      rotateDuration: 28,
      scalePulse: [1, 1.03, 0.98, 1.06, 1],
      scaleDuration: 22
    },

    // --- ACCENT ORBS (secondary mid-ground) ---
    {
      anchor: { cx: 0.62, cy: 0.14 },
      gradientCenter: { gx: 55, gy: 35 },
      depth: 0.4,
      size: '30vmax',
      colors: [`${PL} 28%`, `${P} 8%`],
      blur: 45,
      drift: { x: [0, -45, 30, -38, 0], y: [0, 35, -48, 18, 0] },
      driftDuration: 13,
      rotate: [0, 14, -7, 10, 0],
      rotateDuration: 17,
      scalePulse: [1, 1.08, 0.93, 1.05, 1],
      scaleDuration: 13
    },
    {
      anchor: { cx: 0.35, cy: 0.88 },
      gradientCenter: { gx: 45, gy: 65 },
      depth: 0.85,
      size: '32vmax',
      colors: [`${PD} 25%`, `${PL} 8%`],
      blur: 48,
      drift: { x: [0, 48, -55, 32, 0], y: [0, -38, 28, -52, 0] },
      driftDuration: 15,
      rotate: [0, -12, 6, -9, 0],
      rotateDuration: 19,
      scalePulse: [1, 1.07, 0.94, 1.04, 1],
      scaleDuration: 14
    },
    {
      anchor: { cx: 0.92, cy: 0.45 },
      gradientCenter: { gx: 60, gy: 50 },
      depth: 0.55,
      size: '26vmax',
      colors: [`${P} 22%`, `${PL} 6%`],
      blur: 42,
      drift: { x: [0, -35, 22, -28, 0], y: [0, 28, -38, 16, 0] },
      driftDuration: 14,
      rotate: [0, 10, -6, 8, 0],
      rotateDuration: 20,
      scalePulse: [1, 1.06, 0.95, 1.04, 1],
      scaleDuration: 15
    }
  ];
}

const PRIMARY_ORBS = createAuroraOrbs({
  P: 'var(--primary)',
  PL: 'color-mix(in srgb, var(--primary) 55%, white)',
  PD: 'color-mix(in srgb, var(--primary) 75%, black)'
});

const DANGER_ORBS = createAuroraOrbs({
  P: 'var(--error)',
  PL: 'color-mix(in srgb, var(--error) 55%, white)',
  PD: 'color-mix(in srgb, var(--error) 75%, black)'
});

const MOUSE_PULL = 30;
const GRADIENT_SHIFT = 8;

function buildOrbGradient(orb: OrbConfig, mx: number, my: number): string {
  const dx = mx - orb.anchor.cx;
  const dy = my - orb.anchor.cy;
  const gx = orb.gradientCenter.gx + dx * GRADIENT_SHIFT;
  const gy = orb.gradientCenter.gy + dy * GRADIENT_SHIFT;

  return `radial-gradient(circle at ${gx}% ${gy}%, color-mix(in srgb, ${orb.colors[0]}, transparent) 0%, color-mix(in srgb, ${orb.colors[1]}, transparent) 45%, transparent 70%)`;
}

export function GlobalDropOverlay(props: GlobalDropOverlayProps) {
  const { t } = useTranslation();
  const { isDragging, isStorageFull, isInvalidFileDrag, mousePos } =
    props.globalDropOverlay;

  const trailRef = useRef({ x: 0.5, y: 0.5 });

  const mx = mousePos.x;
  const my = mousePos.y;

  const lerpFactor = 0.08;
  trailRef.current = {
    x: trailRef.current.x + (mx - trailRef.current.x) * lerpFactor,
    y: trailRef.current.y + (my - trailRef.current.y) * lerpFactor
  };
  const tx = trailRef.current.x;
  const ty = trailRef.current.y;

  const sceneOrbs = isInvalidFileDrag ? DANGER_ORBS : PRIMARY_ORBS;
  const accentVar = isInvalidFileDrag ? 'var(--error)' : 'var(--primary)';

  const orbData = useMemo(
    () =>
      sceneOrbs.map((orb) => {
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
    [mx, my, isInvalidFileDrag]
  );

  const spotlightBg = `radial-gradient(ellipse 50% 40% at ${mx * 100}% ${my * 100}%, color-mix(in srgb, ${accentVar} 10%, transparent), transparent)`;

  const trailBg = `radial-gradient(ellipse 60% 50% at ${tx * 100}% ${ty * 100}%, color-mix(in srgb, ${accentVar} 6%, transparent), transparent)`;

  const ambientBg = useMemo(() => {
    const cx = 40 + (mx - 0.5) * 20;
    const cy = 40 + (my - 0.5) * 20;

    return `radial-gradient(ellipse 90% 70% at ${cx}% ${cy}%, color-mix(in srgb, ${accentVar} 5%, transparent), transparent)`;
  }, [mx, my, accentVar]);

  const contentDx = (mx - 0.5) * -4;
  const contentDy = (my - 0.5) * -4;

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
              {sceneOrbs.map((orb, i) => {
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
                        stiffness: 12 + orb.depth * 14,
                        damping: 22,
                        mass: 2.5
                      },
                      y: {
                        type: 'spring',
                        stiffness: 12 + orb.depth * 14,
                        damping: 22,
                        mass: 2.5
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
                      initial={{ opacity: 0, scale: 0.5, rotate: 0 }}
                      animate={{
                        opacity: 1,
                        scale: orb.scalePulse,
                        rotate: orb.rotate,
                        ...orb.drift
                      }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={{
                        opacity: { delay: i * 0.04, duration: 0.5 },
                        scale: {
                          delay: i * 0.04,
                          duration: orb.scaleDuration,
                          repeat: Infinity,
                          repeatType: 'mirror',
                          ease: 'easeInOut'
                        },
                        rotate: {
                          duration: orb.rotateDuration,
                          repeat: Infinity,
                          repeatType: 'mirror',
                          ease: 'easeInOut'
                        },
                        x: {
                          duration: orb.driftDuration,
                          repeat: Infinity,
                          repeatType: 'mirror',
                          ease: 'easeInOut'
                        },
                        y: {
                          duration: orb.driftDuration,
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
                animate={{ opacity: 0.35 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.15, duration: 0.5 }}
                style={{ background: trailBg }}
              />
              <motion.div
                className="pointer-events-none absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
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
              x: { type: 'spring', stiffness: 24, damping: 28 },
              y: { type: 'spring', stiffness: 24, damping: 28 }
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
            ) : isInvalidFileDrag ? (
              <div className="relative">
                <motion.div
                  className="absolute -inset-4 rounded-full opacity-[0.45]"
                  style={{
                    background:
                      'radial-gradient(circle, color-mix(in srgb, var(--error) 22%, transparent), transparent 70%)'
                  }}
                  animate={{
                    scale: [1, 1.45, 1]
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: 'easeInOut'
                  }}
                />
                <div className="relative flex items-center justify-center size-22 rounded-full bg-destructive/10 border border-destructive/20">
                  <motion.div
                    animate={{ y: [0, -3, 0] }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'easeInOut'
                    }}
                  >
                    <ProhibitIcon
                      weight="duotone"
                      className="size-12 text-destructive"
                    />
                  </motion.div>
                </div>
              </div>
            ) : (
              <div className="relative">
                <motion.div
                  className="absolute -inset-4 rounded-full opacity-[0.45]"
                  style={{
                    background:
                      'radial-gradient(circle, color-mix(in srgb, var(--primary) 20%, transparent), transparent 70%)'
                  }}
                  animate={{
                    scale: [1, 1.45, 1]
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: 'easeInOut'
                  }}
                />
                <div className="relative flex items-center justify-center size-22 rounded-full bg-primary/10 border border-primary/20">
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
            ) : isInvalidFileDrag ? (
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
