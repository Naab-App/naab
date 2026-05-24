import { memo, useEffect, useId, useMemo, useState } from 'react';
import type { ISourceOptions } from '@tsparticles/engine';
import Particles, { initParticlesEngine } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import { cn } from '@/utils/common/cn';

let engineInitPromise: Promise<void> | null = null;

function getEngineInitPromise() {
  if (!engineInitPromise) {
    engineInitPromise = initParticlesEngine(async (engine) => {
      await loadSlim(engine);
    });
  }

  return engineInitPromise;
}

interface SparklesCoreProps {
  id?: string;
  className?: string;
  background?: string;
  minSize?: number;
  maxSize?: number;
  speed?: number;
  particleColor?: string;
  particleDensity?: number;
}

export const SparklesCore = memo(function SparklesCore(
  props: SparklesCoreProps
) {
  const [init, setInit] = useState(false);

  useEffect(() => {
    let mounted = true;
    getEngineInitPromise().then(() => {
      if (mounted) {
        setInit(true);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  const particlesOptions = useMemo((): ISourceOptions => {
    const backgroundColor = props.background ?? '#0d47a1';
    const particleColor = props.particleColor ?? '#ffffff';
    const particleDensity = props.particleDensity ?? 120;
    const minSize = props.minSize ?? 1;
    const maxSize = props.maxSize ?? 3;
    const speed = props.speed ?? 4;

    return {
      background: { color: { value: backgroundColor } },
      fullScreen: { enable: false },
      particles: {
        color: { value: particleColor },
        move: {
          enable: true,
          direction: 'none',
          speed: { min: 0.1, max: 1 },
          outModes: { default: 'out' }
        },
        number: {
          density: { enable: true, width: 400, height: 400 },
          value: particleDensity
        },
        opacity: {
          value: { min: 0.1, max: 1 },
          animation: {
            enable: true,
            speed,
            sync: false,
            mode: 'auto',
            startValue: 'random'
          }
        },
        size: { value: { min: minSize, max: maxSize } },
        shape: { type: 'circle' }
      },
      detectRetina: true
    };
  }, [
    props.background,
    props.maxSize,
    props.minSize,
    props.particleColor,
    props.particleDensity,
    props.speed
  ]);

  const generatedId = useId();

  return (
    <div
      className={cn(
        'h-full w-full transition-opacity duration-1000',
        init ? 'opacity-100' : 'opacity-0',
        props.className
      )}
    >
      {init ? (
        <Particles
          id={props.id ?? generatedId}
          className="h-full w-full"
          options={particlesOptions}
        />
      ) : null}
    </div>
  );
});
