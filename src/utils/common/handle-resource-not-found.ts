import { i18n } from '@/integrations/i18n';
import { redirect } from '@tanstack/react-router';
import { toast } from 'sonner';

export async function handleResourceNotFound<T>(
  fetchFn: () => Promise<T>,
  resourceKey: string
): Promise<T> {
  try {
    return await fetchFn();
  } catch {
    toast.error(
      i18n.t(`errors.resourceNotFound.${resourceKey}` as 'errors.default')
    );
    throw redirect({ to: '/dashboard', replace: true });
  }
}
