import { type ReactNode, Suspense, useEffect, useState } from 'react';

type LazyModuleLoader = () => Promise<unknown>;

const preloadedLoaders = new WeakSet<LazyModuleLoader>();

export function preloadLazyModule(loadModule: LazyModuleLoader): void {
  if (preloadedLoaders.has(loadModule)) {
    return;
  }

  preloadedLoaders.add(loadModule);
  void loadModule().catch(() => {
    preloadedLoaders.delete(loadModule);
  });
}

interface DeferredLazyRenderProps {
  isOpen: boolean;
  children: ReactNode;
  fallback?: ReactNode;
  keepMountedAfterOpen?: boolean;
  preload?: boolean;
  preloadModule?: LazyModuleLoader;
}

export function DeferredLazyRender(props: DeferredLazyRenderProps) {
  const [hasOpened, setHasOpened] = useState(props.isOpen);

  useEffect(() => {
    if (props.isOpen) {
      setHasOpened(true);
    }
  }, [props.isOpen]);

  useEffect(() => {
    if (props.preload && props.preloadModule) {
      preloadLazyModule(props.preloadModule);
    }
  }, [props.preload, props.preloadModule]);

  const shouldRender =
    props.isOpen || (props.keepMountedAfterOpen && hasOpened);

  if (!shouldRender) {
    return null;
  }

  return (
    <Suspense fallback={props.fallback ?? null}>{props.children}</Suspense>
  );
}
