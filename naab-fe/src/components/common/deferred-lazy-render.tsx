import { type ReactNode, Suspense, useEffect, useState } from 'react';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';
import { handleRecoverableAssetLoadError } from '@/utils/core/asset-reload-recovery';

type LazyModuleLoader = () => Promise<unknown>;

const DEFAULT_PRELOAD_DELAY_MS = 3000;
const preloadedLoaders = new WeakSet<LazyModuleLoader>();

export function preloadLazyModule(loadModule: LazyModuleLoader): void {
  if (preloadedLoaders.has(loadModule)) {
    return;
  }

  preloadedLoaders.add(loadModule);
  void loadModule().catch((error: unknown) => {
    handleRecoverableAssetLoadError(error);
    preloadedLoaders.delete(loadModule);
  });
}

interface DeferredLazyRenderProps {
  isOpen: boolean;
  children: ReactNode;
  fallback?: ReactNode;
  keepMountedAfterOpen?: boolean;
  preload?: boolean;
  preloadAfterIdle?: boolean;
  preloadDelayMs?: number;
  preloadModule?: LazyModuleLoader;
  warmMountAfterIdle?: boolean;
}

export function DeferredLazyRender(props: DeferredLazyRenderProps) {
  const [hasOpened, setHasOpened] = useState(props.isOpen);
  const [hasWarmMounted, setHasWarmMounted] = useState(props.isOpen);

  useEffect(() => {
    if (props.isOpen) {
      setHasOpened(true);
    }
  }, [props.isOpen]);

  useEffect(() => {
    if (!props.preloadModule) {
      return;
    }

    if (props.preload) {
      preloadLazyModule(props.preloadModule);

      return;
    }

    if (!props.preloadAfterIdle) {
      return;
    }

    const loadModule = props.preloadModule;
    const preloadDelayMs = props.preloadDelayMs ?? DEFAULT_PRELOAD_DELAY_MS;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const cancelSchedule = scheduleAfterFirstPaint(() => {
      timeoutId = setTimeout(() => {
        preloadLazyModule(loadModule);
      }, preloadDelayMs);
    });

    return () => {
      cancelSchedule();
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
    };
  }, [
    props.preload,
    props.preloadAfterIdle,
    props.preloadDelayMs,
    props.preloadModule
  ]);

  useEffect(() => {
    if (!props.warmMountAfterIdle) {
      setHasWarmMounted(false);

      return;
    }

    const cancelSchedule = scheduleAfterFirstPaint(() => {
      setHasWarmMounted(true);
    });

    return () => {
      cancelSchedule();
    };
  }, [props.warmMountAfterIdle]);

  const shouldRender =
    props.isOpen || hasWarmMounted || (props.keepMountedAfterOpen && hasOpened);

  if (!shouldRender) {
    return null;
  }

  return (
    <Suspense fallback={props.fallback ?? null}>{props.children}</Suspense>
  );
}
