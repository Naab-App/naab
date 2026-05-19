import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import { notFound } from '@tanstack/react-router';

export function assertConvexIdParam<
  TParams extends Record<TKey, string>,
  TKey extends string
>(params: TParams, key: TKey): void {
  if (!isLikelyConvexDocumentId(params[key])) {
    throw notFound();
  }
}
