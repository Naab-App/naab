import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState
} from 'react';
import { HouseIcon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

const MOLAR_PATH =
  'M168,24H88A56,56,0,0,0,32,79.75c0,42.72,8,75.4,14.7,95.28,8.72,25.8,20.62,45.49,32.64,54A15.67,15.67,0,0,0,88.47,232a16.09,16.09,0,0,0,16-14.9c.85-11.52,5-49.11,23.53-49.11s22.68,37.59,23.53,49.11a16.09,16.09,0,0,0,9.18,13.36,15.69,15.69,0,0,0,15.95-1.41c12-8.53,23.92-28.22,32.64-54C216,155.15,224,122.47,224,79.75A56,56,0,0,0,168,24Zm3,95.42A8,8,0,1,1,165,95.42L128,80.61,91,95.42A8,8,0,1,1,85,80.57L106.46,72,85,63.42A8,8,0,1,1,91,48.57l37,14.81,37-14.81A8,8,0,1,1,165,63.42L149.54,72Z';

interface FloatingTooth {
  id: number;
  x: number;
  y: number;
  rotation: number;
  delay: number;
  duration: number;
  opacity: number;
}

function generateTeeth(count: number): FloatingTooth[] {
  const teeth: FloatingTooth[] = [];
  for (let i = 0; i < count; i++) {
    teeth.push({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      rotation: Math.random() * 360,
      delay: Math.random() * 4,
      duration: 8 + Math.random() * 12,
      opacity: 0.03 + Math.random() * 0.05
    });
  }

  return teeth;
}

function ToothSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d={MOLAR_PATH} />
    </svg>
  );
}

function FloatingTeethBackground() {
  const teeth = useMemo(() => generateTeeth(14), []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {teeth.map((tooth) => (
        <motion.div
          key={tooth.id}
          className="absolute text-primary"
          style={{
            left: `${tooth.x}%`,
            top: `${tooth.y}%`
          }}
          initial={{ opacity: 0, rotate: tooth.rotation }}
          animate={{
            opacity: [0, tooth.opacity, tooth.opacity, 0],
            y: [0, -60, -120],
            rotate: [tooth.rotation, tooth.rotation + 40, tooth.rotation + 80]
          }}
          transition={{
            duration: tooth.duration,
            delay: tooth.delay,
            repeat: Infinity,
            ease: 'easeInOut'
          }}
        >
          <ToothSvg className="size-6" />
        </motion.div>
      ))}
    </div>
  );
}

function HeroTooth() {
  const gradientId = `hero-tooth-grad-${useId().replace(/:/g, '')}`;

  return (
    <motion.div
      className="relative size-full"
      initial={{ y: 12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.2, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        className="relative size-full"
        animate={{ y: [0, -3, 0] }}
        transition={{
          duration: 4.5,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      >
        <div className="absolute inset-[-18%] rounded-full bg-primary/8 blur-2xl" />
        <div className="absolute inset-[-10%] rounded-full bg-primary/5 blur-xl" />
        <svg
          viewBox="0 0 256 256"
          className="relative size-full drop-shadow-sm"
          aria-hidden
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--color-primary)"
                stopOpacity="0.92"
              />
              <stop
                offset="55%"
                stopColor="var(--color-primary)"
                stopOpacity="0.72"
              />
              <stop
                offset="100%"
                stopColor="var(--color-primary)"
                stopOpacity="0.58"
              />
            </linearGradient>
          </defs>
          <path d={MOLAR_PATH} fill={`url(#${gradientId})`} />
        </svg>
      </motion.div>
    </motion.div>
  );
}

function GlitchDigit({ children, delay }: { children: string; delay: number }) {
  const [glitch, setGlitch] = useState(false);
  const [glitchOffset, setGlitchOffset] = useState({ x: 0, y: 0 });

  const triggerGlitch = useCallback(() => {
    setGlitchOffset({
      x: Math.random() * 3 - 1,
      y: Math.random() * 2 - 1
    });
    setGlitch(true);
    const timeout = setTimeout(() => setGlitch(false), 150);

    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const interval = setInterval(triggerGlitch, 4000 + delay * 1000);

    return () => clearInterval(interval);
  }, [triggerGlitch, delay]);

  return (
    <span className="relative inline-block">
      <span
        className="transition-transform duration-100"
        style={{
          display: 'inline-block',
          transform: glitch
            ? `translate(${glitchOffset.x}px, ${glitchOffset.y}px)`
            : 'none',
          textShadow: glitch
            ? '2px 0 var(--color-primary), -2px 0 var(--color-error)'
            : 'none'
        }}
      >
        {children}
      </span>
    </span>
  );
}

export function NotFound() {
  const { t } = useTranslation();
  const router = useRouter();

  const handleGoHome = () => {
    void router.navigate({ to: '/' });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background-base">
      <FloatingTeethBackground />
      <div className="relative z-10 flex flex-col items-center gap-6 px-6 text-center md:gap-8">
        <motion.div
          className="flex items-center justify-center gap-[0.06em] leading-none md:gap-[0.08em]"
          style={{ fontSize: 'clamp(4rem, 15vw, 9rem)' }}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="inline-flex font-black tracking-tighter text-text-primary/90">
            <GlitchDigit delay={0}>4</GlitchDigit>
          </span>
          <div
            className="relative inline-flex aspect-square h-[0.62em] w-[0.62em] shrink-0 items-center justify-center md:h-[0.66em] md:w-[0.66em]"
            aria-hidden
          >
            <HeroTooth />
          </div>
          <span className="inline-flex font-black tracking-tighter text-text-primary/90">
            <GlitchDigit delay={1.5}>4</GlitchDigit>
          </span>
        </motion.div>
        <motion.div
          className="flex max-w-md flex-col items-center gap-2"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.35, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1 className="text-xl font-semibold text-text-primary md:text-2xl">
            {t('errors.notFoundPage.title')}
          </h1>
          <p className="text-sm leading-relaxed text-text-secondary md:text-base">
            {t('errors.notFoundPage.description')}
          </p>
        </motion.div>
        <motion.div
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <Button
            variant="primary"
            size="xl"
            prefixIcon={HouseIcon}
            onClick={handleGoHome}
          >
            {t('errors.notFoundPage.goHome')}
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
