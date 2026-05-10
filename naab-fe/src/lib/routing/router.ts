import type { AnyRouter } from '@tanstack/react-router';

let routerInstance: AnyRouter | null = null;

export function setRouterInstance(router: AnyRouter) {
  routerInstance = router;
}

export function getRouterInstance(): AnyRouter | null {
  return routerInstance;
}

export function navigateTo(path: string, options?: { replace?: boolean }) {
  if (routerInstance) {
    routerInstance.navigate({ to: path, replace: options?.replace });
  } else {
    window.location.href = path;
  }
}
