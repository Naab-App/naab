import { i18n } from '@/integrations/i18n';
import { redirect } from '@tanstack/react-router';
import { toast } from 'sonner';

interface RouteLoaderErrorOptions {
  message?: string;

  redirectTo?: string;
}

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

    throw error;
  }
}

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
