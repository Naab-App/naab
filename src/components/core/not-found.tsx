import { useCallback, useEffect, useMemo, useState } from 'react';
import { HouseIcon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

const TOOTH_PATH =
  'M24 4c-4.5 0-7.2 2.1-10 5.5C11.2 6.1 8.5 4 4 4 1.5 4 0 6.5 0 10c0 6 3 14 6.5 22 1.5 3.5 3.5 6 5.5 8 1.2 1.2 2 2 2 2s.8-.8 2-2c2-2 4-4.5 5.5-8C25 24 28 16 28 10c0-3.5-1.5-6-4-6z';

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
    <svg viewBox="0 0 28 36" fill="currentColor" className={className}>
      <path d={TOOTH_PATH} />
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
  return (
    <motion.div
      className="relative"
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.2, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
        className="relative"
      >
        <div className="absolute -inset-6 rounded-full bg-primary/8 blur-2xl" />
        <div className="absolute -inset-3 rounded-full bg-primary/5 blur-xl" />
        <svg
          viewBox="0 0 28 36"
          className="relative size-20 drop-shadow-sm md:size-24"
        >
          <defs>
            <linearGradient id="tooth-grad" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--color-primary)"
                stopOpacity="0.9"
              />
              <stop
                offset="100%"
                stopColor="var(--color-primary)"
                stopOpacity="0.6"
              />
            </linearGradient>
          </defs>
          <path d={TOOTH_PATH} fill="url(#tooth-grad)" />
          <path
            d="M10 12c0 0 2 2 4 2s4-2 4-2"
            fill="none"
            stroke="var(--color-primary-foreground)"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.6"
          />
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
          className="flex items-center gap-3 md:gap-4"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="text-[clamp(4rem,15vw,9rem)] font-black leading-none tracking-tighter text-text-primary/90">
            <GlitchDigit delay={0}>4</GlitchDigit>
          </span>
          <HeroTooth />
          <span className="text-[clamp(4rem,15vw,9rem)] font-black leading-none tracking-tighter text-text-primary/90">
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
        <motion.p
          className="mt-2 text-xs text-text-tertiary"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
        >
          {t('errors.notFoundPage.hint')}
        </motion.p>
      </div>
    </div>
  );
}
