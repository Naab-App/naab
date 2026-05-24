import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import { notFound } from '@tanstack/react-router';

export function assertConvexIdParam<const TKey extends string>(
  params: Record<TKey, string>,
  key: TKey
): void {
  if (!isLikelyConvexDocumentId(params[key])) {
    throw notFound();
  }
}
