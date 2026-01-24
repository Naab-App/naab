import { redirect } from '@tanstack/react-router';

import { i18n } from '@/integrations/i18n';
import { toast } from 'sonner';

interface RouteLoaderErrorOptions {
  /** Custom error message to show in toast. Falls back to generic error message. */
  message?: string;
  /** Route to redirect to on error. If not provided, navigation will be cancelled. */
  redirectTo?: string;
}

/**
 * Handles errors in route loaders by showing a toast and optionally redirecting.
 * Use this to wrap async operations in route loaders that should fail gracefully.
 *
 * @example
 * ```ts
 * loader: async ({ context }) => {
 *   const data = await handleRouteLoaderError(
 *     () => context.queryClient.ensureQueryData(queryOptions()),
 *     { message: 'Failed to load patients' }
 *   );
 *   return { data };
 * }
 * ```
 */
export async function handleRouteLoaderError<T>(
  fn: () => Promise<T>,
  options?: RouteLoaderErrorOptions
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    const message = options?.message || i18n.t('errors.default');
    toast.error(message);

    if (options?.redirectTo) {
      throw redirect({ to: options.redirectTo, replace: true });
    }

    // Re-throw to cancel navigation and stay on current page
    throw error;
  }
}

/**
 * Wraps a loader function with error handling.
 * Shows toast on error and cancels navigation (stays on previous page).
 *
 * @example
 * ```ts
 * export const Route = createFileRoute('/_app/patients')({
 *   loader: withRouteErrorHandling(async ({ context }) => {
 *     await context.queryClient.ensureQueryData(patientsListQueryOptions());
 *   })
 * });
 * ```
 */
export function withRouteErrorHandling<TArgs, TReturn>(
  loaderFn: (args: TArgs) => Promise<TReturn>,
  options?: RouteLoaderErrorOptions
): (args: TArgs) => Promise<TReturn> {
  return async (args: TArgs) => {
    try {
      return await loaderFn(args);
    } catch (error) {
      const message = options?.message || i18n.t('errors.default');
      toast.error(message);

      if (options?.redirectTo) {
        throw redirect({ to: options.redirectTo, replace: true });
      }

      throw error;
    }
  };
}
