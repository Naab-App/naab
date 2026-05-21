import { i18n } from '@/integrations/i18n/config';
import { queryClient } from '@/lib/convex/client';
import { isPermissionError } from '@/lib/errors';
import { routeTree } from '@/routeTree.gen';
import { createRouter } from '@tanstack/react-router';
import { toast } from 'sonner';
import { NotFound } from '@/components/core/not-found';
import { RouteErrorFallback } from '@/components/core/route-error-fallback';
import {
  isRecoverableAssetLoadError,
  recoverStaleBuild
} from '@/utils/core/loaders/app-version';

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultStructuralSharing: true,
  defaultStaleTime: Infinity,
  defaultPreloadStaleTime: 0,
  defaultViewTransition: false,
  disableGlobalCatchBoundary: true,
  defaultErrorComponent: RouteErrorFallback,
  defaultNotFoundComponent: NotFound,
  defaultOnCatch: (error) => {
    if (isRecoverableAssetLoadError(error)) {
      void recoverStaleBuild();
    } else if (isPermissionError(error)) {
      void router.navigate({ to: '/', replace: true });
    } else {
      toast.error(i18n.t('errors.default'));
    }
  }
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
